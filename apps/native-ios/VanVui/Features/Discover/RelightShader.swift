/// Metal source of the relight pass, compiled on the device when the gallery opens.
/// It is not a `.metal` file on purpose: that needs the separately downloaded Metal Toolchain
/// at build time, and the on-device compiler takes all four maps as textures anyway.
nonisolated enum RelightShader {
    static let source = """
    #include <metal_stdlib>
    using namespace metal;

    struct Light {
        float4 lampColor;
        float4 ambient;
        float2 lamp;
        float2 lean;
        float2 size;
        float reach;
        float height;
        float debugMap;
    };

    struct Raster {
        float4 position [[position]];
        float2 uv;
    };

    vertex Raster relightVertex(uint id [[vertex_id]]) {
        float2 corner = float2((id << 1) & 2, id & 2);
        Raster out;
        out.position = float4(corner * float2(2.0, -2.0) + float2(-1.0, 1.0), 0.0, 1.0);
        out.uv = corner;
        return out;
    }

    fragment float4 relightFragment(Raster in [[stage_in]], constant Light &light [[buffer(0)]],
                                    texture2d<float> paintMap [[texture(0)]],
                                    texture2d<float> normalMap [[texture(1)]],
                                    texture2d<float> depthMap [[texture(2)]],
                                    texture2d<float> roughMap [[texture(3)]]) {
        constexpr sampler s(filter::linear, address::clamp_to_edge);
        float2 uv = in.uv;
        float2 lamp = light.lamp;

        // Near things slide a little more than far ones as the lamp or the device moves.
        float nearness = depthMap.sample(s, uv).r;
        float2 suv = clamp(uv - light.lean * (nearness - 0.45) * 9.0 / light.size, 0.0, 1.0);

        float3 base = paintMap.sample(s, suv).rgb;
        float3 encoded = normalMap.sample(s, suv).rgb;
        float depth = depthMap.sample(s, suv).r;
        float rough = roughMap.sample(s, suv).r;

        if (light.debugMap > 0.5) {
            if (light.debugMap < 1.5) return float4(encoded, 1.0);
            return float4(float3(light.debugMap < 2.5 ? depth : rough), 1.0);
        }

        // Tangent-space normals are +Y up; texture Y grows downwards, so flip it once here.
        float3 tangent = encoded * 2.0 - 1.0;
        float3 normal = normalize(float3(tangent.x, -tangent.y, max(tangent.z, 0.2)));

        float aspect = light.size.x / light.size.y;
        float3 surface = float3(uv.x * aspect, uv.y, depth * 0.16);
        float3 toLamp = float3(lamp.x * aspect, lamp.y, light.height) - surface;
        float dist = length(toLamp.xy);
        float3 L = normalize(toLamp);
        float3 H = normalize(L + float3(0.0, 0.0, 1.0));

        // Soft shadow: walk towards the lamp and see whether something nearer to us is in the way.
        float2 toward = lamp - suv;
        toward *= min(1.0, 0.12 / max(length(toward), 0.0001));
        float blocker = 0.0;
        for (int i = 1; i <= 8; i++) {
            float t = float(i) / 8.0;
            float other = depthMap.sample(s, suv + toward * t).r;
            blocker = max(blocker, (other - depth - 0.05 * t - 0.02) * 5.0);
        }
        float visibility = 1.0 - 0.55 * clamp(blocker, 0.0, 1.0);

        float falloff = 1.0 / (1.0 + pow(dist / light.reach, 2.6));
        float diffuse = max(dot(normal, L), 0.0);
        float gloss = 1.0 - rough;
        float specular = pow(max(dot(normal, H), 0.0), mix(8.0, 90.0, gloss)) * (0.08 + 0.9 * gloss * gloss);

        float3 lampColor = light.lampColor.rgb;
        float3 color = base * light.ambient.rgb;
        color += base * lampColor * diffuse * falloff * visibility * 1.35;
        color += lampColor * specular * falloff * visibility * 0.75;
        // A little light in the air around the lamp itself.
        color += lampColor * exp(-dist * dist / 0.006) * 0.16;

        // Roll off the highlights so the painting never burns out to flat white.
        float3 over = max(color - 0.8, 0.0);
        color = min(color, 0.8) + over / (1.0 + 2.2 * over);
        return float4(color, 1.0);
    }
    """
}
