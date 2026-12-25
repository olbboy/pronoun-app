#!/usr/bin/env node
/**
 * Bespoke Vietnamese Gouache Storybook Illustration Suite Generator
 * Generates 100% unique, zero-reuse illustrations across:
 *   - 15 Bé ngoan (MORAL_LESSONS: ethics-dd-01..15)
 *   - 34 Truyện kể (STORY_TALES: story-tr-01..34)
 *   - 46 Tập đọc & Câu đố (READING_PASSAGES: rd-*)
 *   - 36 Missing & Reused WORD_BANK words (word-*)
 *   - 3 World Destination Landmarks (world-reading, world-tones, world-workshop)
 *   - 5 Mascot poses (mascot-ga-*) and 8 riddle hint covers (riddle-*, never the answer),
 *     and 8 toy cards (toy-*) for the picture strip in the native app,
 *     and 3 roadside plants (journey-*) that open as the child finishes a stage,
 *     and 6 wide village scenes (lesson-*, 1344 x 896) that stand behind the exercises,
 *     with 3 loose pieces the child plays with there (play-*, cut out by cut-out-journey.py)
 *
 * Usage:
 *   node scripts/generate-illustrations.mjs --only=ethics-dd-01,story-tr-01
 *   node scripts/generate-illustrations.mjs --group=ethics
 *   node scripts/generate-illustrations.mjs --group=stories
 *   node scripts/generate-illustrations.mjs --group=readings
 *   node scripts/generate-illustrations.mjs --group=words
 *   node scripts/generate-illustrations.mjs --group=all
 */

import { execFile } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { POEM_PICTURE_BRIEFS } from './poem-picture-briefs.mjs';

const execFileAsync = promisify(execFile);
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const OUT_DIR = resolve(ROOT, 'apps/web/public/illustrations');

const MASTER_STYLE =
  "Warm Vietnamese children's picture book matte gouache and soft watercolor illustration, sunlit cream paper background (#FFFBF2), joyful expressive rounded character shapes, warm coral red, honey gold, jade green, and soft sky blue pastel palette, charming handcrafted storybook brushstrokes, centered clear focal composition readable even as a small square thumbnail, gentle timeless aesthetic for ages 3 to 6. Strictly NO text, NO letters, NO words, NO numbers, NO speech bubbles, NO watermarks, NO frames or borders.";

// Scenes and objects only: MASTER_STYLE's "character shapes" and "ages 3 to 6" make the model add children.
const SCENERY_STYLE =
  "Warm Vietnamese picture book matte gouache and soft watercolor painting of scenery and objects only, uninhabited, quiet and empty, sunlit cream paper background (#FFFBF2), soft rounded shapes, warm coral red, honey gold, jade green, and soft sky blue pastel palette, handcrafted storybook brushstrokes, centered clear focal composition readable even as a small square thumbnail. Strictly NO text, NO letters, NO numbers, NO watermarks, NO frames or borders.";

const MODELS = [
  'gemini-2.5-flash-image',
  'gemini-3.1-flash-image-preview',
  'gemini-3.1-flash-lite-image',
  'gemini-3-pro-image-preview',
];

export const ILLUSTRATION_BRIEFS = [
  // ================= 15 BÉ NGOAN (MORAL_LESSONS) =================
  {
    key: 'ethics-dd-01',
    group: 'ethics',
    prompt: 'A cheerful young Vietnamese child stretching awake happily in a cozy bed beside a cute smiling yellow alarm clock ringing gently, warm golden morning sunrise streaming through a wooden window with a crowing rooster perched outside.',
  },
  {
    key: 'ethics-dd-02',
    group: 'ethics',
    prompt: 'A determined cute little green turtle wearing a tiny red school backpack walking steadily along a sunlit Vietnamese village path toward a red-roofed schoolhouse, while a playful white rabbit chases colorful butterflies beside wildflowers.',
  },
  {
    key: 'ethics-dd-03',
    group: 'ethics',
    prompt: 'Two happy Vietnamese elementary children with neat backpacks walking safely hand in hand along a wide paved sidewalk lined with shady green trees, sunny calm village street beside them.',
  },
  {
    key: 'ethics-dd-04',
    group: 'ethics',
    prompt: 'A smiling tidy Vietnamese child with sparkling clean face and neatly combed hair happily brushing teeth with bubbly white foam beside a fresh folded uniform and soft towel in a bright sunlit bathroom.',
  },
  {
    key: 'ethics-dd-05',
    group: 'ethics',
    prompt: 'A kind warm Vietnamese female teacher in a soft pastel ao dai smiling gently in a sunlit wooden classroom, listening warmly to three happy respectful young students standing neatly.',
  },
  {
    key: 'ethics-dd-06',
    group: 'ethics',
    prompt: 'A neat row of respectful young Vietnamese schoolchildren standing straight and proud in a sunny school courtyard gazing up at a bright red flag with a golden star fluttering peacefully in the morning breeze under green trees.',
  },
  {
    key: 'ethics-dd-07',
    group: 'ethics',
    prompt: 'Three attentive young Vietnamese children sitting neatly at warm wooden classroom desks, one smiling child politely raising a hand to speak while sunlight shines through classroom windows.',
  },
  {
    key: 'ethics-dd-08',
    group: 'ethics',
    prompt: 'A spotless cozy child study desk made of warm wood with neatly stacked colorful covered notebooks, sharpened colored pencils in a ceramic cup, an open picture book, and a warm yellow desk lamp.',
  },
  {
    key: 'ethics-dd-09',
    group: 'ethics',
    prompt: 'A brave smiling young Vietnamese child walking confidently down a peaceful moonlit village lane holding a warm glowing golden star lantern that lights the way, twinkling fireflies and cozy houses nearby.',
  },
  {
    key: 'ethics-dd-10',
    group: 'ethics',
    prompt: 'Four joyful young Vietnamese children playing and learning together on a sunlit grass courtyard, two sharing colorful crayons over a drawing pad and two happily playing jump rope.',
  },
  {
    key: 'ethics-dd-11',
    group: 'ethics',
    prompt: 'A polite young Vietnamese child wearing a small school backpack folding arms respectfully and bowing warmly to say goodbye to smiling loving grandparents on the sunlit porch of a tiled-roof Vietnamese home.',
  },
  {
    key: 'ethics-dd-12',
    group: 'ethics',
    prompt: 'A gentle caring Vietnamese child tiptoeing quietly with a soft smile and finger near lips on a shaded veranda while a peaceful silver-haired grandfather naps comfortably in a woven bamboo hammock beneath green leaves.',
  },
  {
    key: 'ethics-dd-13',
    group: 'ethics',
    prompt: 'A cheerful respectful Vietnamese child bowing slightly with clasped hands to warmly greet a smiling elderly neighbor carrying a woven basket along a sunny flower-lined village street.',
  },
  {
    key: 'ethics-dd-14',
    group: 'ethics',
    prompt: 'Two kind Vietnamese children facing each other in a sunny garden, one happily handing a pretty pink flower and a dropped pencil back to a grateful smiling friend, warm hearts and sunlight in the air.',
  },
  {
    key: 'ethics-dd-15',
    group: 'ethics',
    prompt: 'A joyful young Vietnamese child kneeling gently beside a tender green young tree sapling in a sunny garden, watering it carefully with a bright sky-blue watering can while butterflies flutter above blooming flowers.',
  },

  // ================= 34 TRUYỆN KỂ (STORY_TALES) =================
  {
    key: 'story-tr-01',
    group: 'stories',
    prompt: 'Vietnamese legend of Lac Long Quan and Au Co depicted warmly for young children: a majestic gentle golden sea dragon rising from turquoise waves and a graceful fairy maiden in flowing silk robes watching over a glowing nest of pearly golden eggs between lush green mountains and sparkling ocean.',
  },
  {
    key: 'story-tr-02',
    group: 'stories',
    prompt: 'Three adorable little white baby goats peeking cautiously from behind a sturdy wooden cottage door while a sneaky grey wolf stands outside on a sunny forest path, warm storybook scene.',
  },
  {
    key: 'story-tr-03',
    group: 'stories',
    prompt: 'Vietnamese folk tale of Mai An Tiem: a cheerful determined couple on a sunny golden sandy tropical island proudly holding a huge striped dark-green watermelon sliced open showing juicy bright red flesh and black seeds beside sparkling blue waves.',
  },
  {
    key: 'story-tr-04',
    group: 'stories',
    prompt: 'A gentle smiling mossy green mountain with a joyful laughing face opening softly to reveal sparkling golden nuggets while a humble kind young Vietnamese boy sits below reading an open book beside a friendly little dog and cat.',
  },
  {
    key: 'story-tr-05',
    group: 'stories',
    prompt: 'A sweet grey fluffy rabbit with long ears joyfully hugging a cute little round hedgehog on a blooming spring meadow full of tiny wildflowers and fluttering yellow butterflies.',
  },
  {
    key: 'story-tr-06',
    group: 'stories',
    prompt: 'Vietnamese legend of Saint Giong illustrated heroically and warmly for children: a noble young hero in gleaming silver-blue armor riding a majestic prancing iron horse carrying a cluster of tall green bamboo stalks under bright golden clouds.',
  },
  {
    key: 'story-tr-07',
    group: 'stories',
    prompt: 'A tender young Vietnamese girl in a simple warm cloth jacket gently cradling a radiant pure-white chrysanthemum flower with hundreds of delicate silky petals glowing softly beneath a gnarled banyan tree.',
  },
  {
    key: 'story-tr-08',
    group: 'stories',
    prompt: 'A clever smiling Vietnamese farmer in a conical straw hat happily harvesting plump golden corn cobs from tall green cornstalks in a sunlit field while a silly goofy little forest imp looks puzzled in the distance.',
  },
  {
    key: 'story-tr-09',
    group: 'stories',
    prompt: 'A wise elderly Vietnamese father smiling warmly beside his oldest son who opens a humble cloth bundle filled with glowing colorful books and scrolls, shining brighter than a small golden chest nearby.',
  },
  {
    key: 'story-tr-10',
    group: 'stories',
    prompt: 'A magnificent iridescent blue-and-emerald peacock spreading its glittering tail feathers proudly beside a glossy black crow standing on a sunlit mossy branch in a lush green forest.',
  },
  {
    key: 'story-tr-11',
    group: 'stories',
    prompt: 'Vietnamese folk hero Yet Kieu depicted cheerfully for kids: a strong agile Vietnamese swimmer gliding effortlessly underwater like a fish among friendly sparkling blue waves, coral, and wooden boats above.',
  },
  {
    key: 'story-tr-12',
    group: 'stories',
    prompt: 'A loving youngest daughter with a warm gentle smile arriving quickly to care for her silver-haired mother in a cozy sunlit Vietnamese bamboo cottage, surrounded by fluttering little squirrels and warm tea.',
  },
  {
    key: 'story-tr-13',
    group: 'stories',
    prompt: 'A bright clever young Vietnamese boy in traditional festive tunic smiling confidently as he hands a tiny shiny sewing needle to a surprised royal messenger in an ornate sunlit palace courtyard.',
  },
  {
    key: 'story-tr-14',
    group: 'stories',
    prompt: 'Young scholar Cao Ba Quat diligently practicing graceful calligraphy strokes with a bamboo brush on crisp white rice paper by warm golden lantern light, neat inkstone and rolled scrolls beside him.',
  },
  {
    key: 'story-tr-15',
    group: 'stories',
    prompt: 'A brave united herd of strong Vietnamese water buffaloes standing shoulder to shoulder in a protective circle around tiny cute buffalo calves on a grassy meadow at golden sunset.',
  },
  {
    key: 'story-tr-16',
    group: 'stories',
    prompt: 'Vietnamese heroines Hai Ba Trung depicted nobly for children: two courageous Vietnamese sisters in regal crimson and golden tunics standing beside a gleaming ancient bronze Dong Son drum shining under golden clouds.',
  },
  {
    key: 'story-tr-17',
    group: 'stories',
    prompt: 'A kind big brown bear smiling warmly as a cute hedgehog divides one shiny red apple into four equal crisp slices to share happily with a white rabbit and a cheerful black crow beneath an autumn apple tree.',
  },
  {
    key: 'story-tr-18',
    group: 'stories',
    prompt: 'A friendly strong Vietnamese farmer standing beside a glowing dark iron forge shaping a sturdy shiny plowshare and farming tools in front of lush green terraced rice fields.',
  },
  {
    key: 'story-tr-19',
    group: 'stories',
    prompt: 'Young prodigy Nguyen Hien as a joyful Vietnamese buffalo boy flying a big soaring crescent kite with a flute high in a sunlit sky while holding an open book and a tiny glowing firefly eggshell lantern.',
  },
  {
    key: 'story-tr-20',
    group: 'stories',
    prompt: 'A kind gentle silver-bearded Vietnamese grandfather in a simple khaki tunic smiling warmly as he hands colorful wrapped candies to a circle of joyful young children in a sunny garden courtyard.',
  },
  {
    key: 'story-tr-21',
    group: 'stories',
    prompt: 'Two loving Vietnamese brothers carrying golden rice sheaves toward each other under a giant luminous full moon over peaceful silver-lit paddy fields, smiling warmly in affectionate surprise.',
  },
  {
    key: 'story-tr-22',
    group: 'stories',
    prompt: 'A clever playful little brown monkey sitting safely high up in a leafy riverside fruit tree smiling down at a surprised green crocodile swimming in a sparkling blue river.',
  },
  {
    key: 'story-tr-23',
    group: 'stories',
    prompt: 'A gentle kind-hearted young girl in pastel silk robes smiling warmly as delicate pink blossoms and tiny sparkling pearls float magically from her joyful words beside a clear forest spring.',
  },
  {
    key: 'story-tr-24',
    group: 'stories',
    prompt: 'A graceful snowy white stork spreading its wide wings joyfully in a dewy golden sunrise meadow beside its cheerful little reddish-brown weasel friend smiling up from lush green grass.',
  },
  {
    key: 'story-tr-25',
    group: 'stories',
    prompt: 'A tiny thumb-sized cheerful boy smiling in wonder inside the soft pink petals of a giant blooming rose flower where three tiny friendly fairies in green, red, and golden dresses welcome him warmly.',
  },
  {
    key: 'story-tr-26',
    group: 'stories',
    prompt: 'A happy Vietnamese father and his children planting small leafy tree saplings together on sunlit rolling hills transforming into a lush green timber forest beside cozy wooden stilt houses.',
  },
  {
    key: 'story-tr-27',
    group: 'stories',
    prompt: 'A calm clever elderly Vietnamese fisherman standing on a sunny sandy beach holding a gleaming antique bronze jar with its lid firmly sealed while wispy blue sea clouds swirl peacefully over ocean waves.',
  },
  {
    key: 'story-tr-28',
    group: 'stories',
    prompt: 'A loving Vietnamese mother gently hugging her curious young son by a sunny wooden window looking out at a sparkling blue river with tiny white sailboats and cows grazing on a green bank.',
  },
  {
    key: 'story-tr-29',
    group: 'stories',
    prompt: 'A hardworking gentle young girl weaving vibrant rainbow silk cloth on a traditional wooden loom using a glowing shiny golden shuttle, beside a cozy basket of freshly baked warm golden bread.',
  },
  {
    key: 'story-tr-30',
    group: 'stories',
    prompt: 'A proud brave colorful rooster with glossy black wings, bright red comb, and golden breast feathers holding a sparkling golden coin in its beak beside a cozy grandmother cottage with garden flowers.',
  },
  {
    key: 'story-tr-31',
    group: 'stories',
    prompt: 'A radiant fairy-tale princess with flowing golden hair smiling from a sparkling crystal glass tower beside a lush forest while a kind young hero approaches accompanied by friendly singing birds and forest ants.',
  },
  {
    key: 'story-tr-32',
    group: 'stories',
    prompt: 'A wise calm traditional Vietnamese village judge smiling knowingly beside a wooden courtyard table holding a clear water bowl and gleaming silver coins as two villagers watch in amazement.',
  },
  {
    key: 'story-tr-33',
    group: 'stories',
    prompt: 'A courageous young Vietnamese folk hero standing proudly on a sunlit green hill beside blooming red flamboyant flowers, gazing peacefully over a thriving calm Vietnamese village below.',
  },
  {
    key: 'story-tr-34',
    group: 'stories',
    prompt: 'A warm sunny highland Vietnamese wooden classroom where a smiling kind teacher and happy ethnic minority children in colorful embroidered tunics cheer joyfully around shiny new notebooks and pencils.',
  },

  // ================= 46 TẬP ĐỌC & CÂU ĐỐ (READING_PASSAGES) =================
  {
    key: 'rd-em-yeu-co-giao',
    group: 'readings',
    prompt: 'A joyful young Vietnamese child offering a bouquet of bright yellow daisies to a warm smiling female teacher in front of a sunny elementary school gate.',
  },
  {
    key: 'rd-he-ve',
    group: 'readings',
    prompt: 'A vibrant Vietnamese summer countryside scene with fiery red flamboyant tree blossoms, golden lotus flowers on a calm pond, and bright blue sky with fluffy clouds.',
  },
  {
    key: 'rd-do-em-chu-heo',
    group: 'readings',
    prompt: 'A cute plump rosy pink piglet with a curly tail and round snout smiling happily beside a cozy wooden farm fence and green clover.',
  },
  {
    key: 'rd-do-em-cai-tay',
    group: 'readings',
    prompt: 'A cute pastel pink-and-blue rectangular school pencil eraser resting playfully on a clean lined notebook page with tiny soft sparkles.',
  },
  {
    key: 'rd-do-em-but-chi',
    group: 'readings',
    prompt: 'A cheerful sharpened bright yellow wooden pencil with a pink tip drawing graceful swirling colorful waves across a cream sketchbook page.',
  },
  {
    key: 'rd-do-em-con-trau',
    group: 'readings',
    prompt: 'A gentle friendly dark-grey Vietnamese water buffalo with curved crescent horns standing happily in a lush green flooded rice paddy under soft sunlight.',
  },
  {
    key: 'rd-do-em-con-ong',
    group: 'readings',
    prompt: 'A cute chubby golden-and-brown striped honeybee with sparkling translucent wings happily gathering sweet nectar from a blooming orange sunflower.',
  },
  {
    key: 'rd-do-em-ga-trong',
    group: 'readings',
    prompt: 'A handsome colorful Vietnamese rooster with a bright red comb and glossy emerald tail feathers crowing proudly on a bamboo fence at golden dawn.',
  },
  {
    key: 'rd-do-em-luoi-cay',
    group: 'readings',
    prompt: 'A gleaming traditional Vietnamese wooden plow with a shiny curved metal blade resting beside freshly turned rich brown earth and sprouting green rice shoots.',
  },
  {
    key: 'rd-do-em-hon-gach',
    group: 'readings',
    prompt: 'A neat cozy stack of warm terracotta-red clay bricks glowing in sunlight beside a newly built cheerful little cottage garden wall.',
  },
  {
    key: 'rd-td-01',
    group: 'readings',
    prompt: 'A charming Vietnamese village elementary school with fresh red-tiled roof standing peacefully amid lush emerald green rice fields with two happy children walking along the sunny path.',
  },
  {
    key: 'rd-td-02',
    group: 'readings',
    prompt: 'A crisp brand-new colorful Vietnamese children picture book opened wide on a sunlit wooden desk, releasing gentle magical sparkles, little stars, and colorful paper butterflies.',
  },
  {
    key: 'rd-td-03',
    group: 'readings',
    prompt: 'A gentle smiling Vietnamese teacher pointing warmly to an illustrated flower chart in a bright sunny classroom while attentive little kids listen happily.',
  },
  {
    key: 'rd-td-04',
    group: 'readings',
    prompt: 'An adorable fluffy little brown baby songbird perched on a leafy green branch diligently practicing singing musical notes while its proud mother bird smiles nearby.',
  },
  {
    key: 'rd-td-05',
    group: 'readings',
    prompt: 'A loving silver-haired grandfather gently handing a neat stack of crisp new notebooks tied with a red ribbon to a delighted smiling Vietnamese child.',
  },
  {
    key: 'rd-td-06',
    group: 'readings',
    prompt: 'A majestic sprawling tropical almond tree (cay bang) in a Vietnamese schoolyard with broad lush green umbrella-shaped leaves shading happy playing children.',
  },
  {
    key: 'rd-td-07',
    group: 'readings',
    prompt: 'Cute woodland friends including a white bunny and a fluffy squirrel playing happily on a peaceful moonlit meadow bathed in soft silver-gold moonlight.',
  },
  {
    key: 'rd-td-08',
    group: 'readings',
    prompt: 'A cheerful young Vietnamese child skipping joyfully along a sunlit tree-lined village road with a bright blue schoolbag and fluttering yellow butterflies.',
  },
  {
    key: 'rd-td-09',
    group: 'readings',
    prompt: 'Two adorable little goats—one snowy white and one soft black—standing face to face on a narrow wooden plank bridge arching over a sparkling blue brook.',
  },
  {
    key: 'rd-td-10',
    group: 'readings',
    prompt: 'A clever glossy black crow carefully dropping smooth little pebbles from its beak into a tall terracotta water pitcher so the clear blue water rises to the brim.',
  },
  {
    key: 'rd-td-11',
    group: 'readings',
    prompt: 'A warm tender Vietnamese mother gently cradling her peacefully sleeping baby in a sunlit room with soft golden rays and woven bamboo fan nearby.',
  },
  {
    key: 'rd-td-12',
    group: 'readings',
    prompt: 'A cozy woven cotton hammock swaying gently between two shady green garden trees with a peacefully napping baby and a soft breeze stirring blossoms.',
  },
  {
    key: 'rd-td-13',
    group: 'readings',
    prompt: 'A friendly smiling Vietnamese postman wearing a neat green cap riding a classic bicycle with a leather mailbag full of envelopes down a sunny flower-lined village lane.',
  },
  {
    key: 'rd-cai-bong',
    group: 'readings',
    prompt: 'Vietnamese nursery rhyme Cai Bong: a sweet helpful little girl in a pastel traditional blouse gently helping her mother carry a small woven basket along a sunlit village bridge over a lotus pond.',
  },
  {
    key: 'rd-td-15',
    group: 'readings',
    prompt: 'A funny chubby little grey mouse peeking cheerfully out of a giant woven grain basket full of golden rice kernels in a cozy sunlit pantry.',
  },
  {
    key: 'rd-td-16',
    group: 'readings',
    prompt: 'A loving Vietnamese grandmother with silver hair in a neat bun sitting on a bamboo veranda hugging her smiling little grandchild beneath a blooming peach tree.',
  },
  {
    key: 'rd-td-17',
    group: 'readings',
    prompt: 'Two creative little Vietnamese kids happily molding colorful clay toy animals—a tiny yellow duck, green turtle, and red fish—on a sunny wooden craft table.',
  },
  {
    key: 'rd-td-18',
    group: 'readings',
    prompt: 'A joyful multigenerational Vietnamese family—grandparents, parents, and two smiling children—sharing fresh tropical fruit around a warm round wooden table on a sunny porch.',
  },
  {
    key: 'rd-td-19',
    group: 'readings',
    prompt: 'A delighted young Vietnamese child running with open arms to welcome a smiling mother returning home from the market carrying a woven basket of fresh fruit and flowers.',
  },
  {
    key: 'rd-td-20',
    group: 'readings',
    prompt: 'A gentle little Vietnamese girl admiring a single dewy velvet pink rose blooming on a garden bush with sparkling morning raindrops, hands tucked kindly behind her back.',
  },
  {
    key: 'rd-td-21',
    group: 'readings',
    prompt: 'Two joyful young children splashing happily with paper boats in a shallow sunlit stream surrounded by blooming summer wildflowers and buzzing dragonflies.',
  },
  {
    key: 'rd-td-22',
    group: 'readings',
    prompt: 'A graceful golden-brown skylark bird soaring joyfully into a bright sunny blue sky above swaying emerald green rice fields, singing happily.',
  },
  {
    key: 'rd-td-23',
    group: 'readings',
    prompt: 'A serene panoramic Vietnamese countryside landscape with winding silver river, bamboo groves, golden ripening rice fields, and tiny red-roofed houses under a warm sun.',
  },
  {
    key: 'rd-td-24',
    group: 'readings',
    prompt: 'A bright vivid rainbow arching across a freshly washed sky after a summer rain shower, glistening dewdrops on lush green leaves and cheerful little chicks peeking out.',
  },
  {
    key: 'rd-td-25',
    group: 'readings',
    prompt: 'Two adorable animal best friends—a cheerful yellow duckling swimming in a clear pond and a fluffy baby chick smiling warmly from the grassy bank.',
  },
  {
    key: 'rd-td-26',
    group: 'readings',
    prompt: 'A cheerful sunlit modern craft workshop building with clean pastel walls, neat skylights, spinning friendly gears visible inside, and green trees planted around its courtyard.',
  },
  {
    key: 'rd-td-27',
    group: 'readings',
    prompt: 'A vibrant Central Highlands (Tay Nguyen) Vietnamese landscape with a majestic tall Rong communal house, lush green coffee hills, and a friendly smiling baby elephant.',
  },
  {
    key: 'rd-td-28',
    group: 'readings',
    prompt: 'A kind wise elderly Vietnamese grandfather in simple indigo mountain tunic walking along a peaceful green forest stream beside lush bamboo and clear sparkling waterfalls.',
  },
  {
    key: 'rd-chim-sau',
    group: 'readings',
    prompt: 'A tiny nimble olive-green tailorbird perched gracefully on a sunlit citrus branch happily catching a little green caterpillar to protect the blooming garden leaves.',
  },
  {
    key: 'rd-trang-sang',
    group: 'readings',
    prompt: 'A huge glowing golden full moon illuminating a cozy Vietnamese courtyard with a wooden table of mooncakes, woven mats, and a happy family admiring the starry night sky.',
  },
  {
    key: 'rd-td-31',
    group: 'readings',
    prompt: 'A friendly smiling mining engineer in a bright yellow safety helmet with a warm headlamp showing sparkling crystal minerals inside a clean sunlit rocky hillside.',
  },
  {
    key: 'rd-td-32',
    group: 'readings',
    prompt: 'A lively golden-brown paddy field crab emerging cheerfully from its tidy mud burrow beside tender green rice shoots and glistening morning dew.',
  },
  {
    key: 'rd-td-33',
    group: 'readings',
    prompt: 'A glowing golden sunrise over a peaceful Vietnamese alluvial river plain covered in lush green cornfields and fluttering white egrets.',
  },
  {
    key: 'rd-td-34',
    group: 'readings',
    prompt: 'A peaceful fragrant garden of pure white le-ki-ma blossoms blooming gracefully beside a calm turquoise coastal sea under bright golden morning light.',
  },
  {
    key: 'rd-td-35',
    group: 'readings',
    prompt: 'A friendly Vietnamese farmer holding fresh ripe turnips beside a sunlit garden patch while a comical furry brown bear scratches its head curiously nearby.',
  },
  {
    key: 'rd-td-36',
    group: 'readings',
    prompt: 'A joyful young Vietnamese first-grader waving happily beside colorful balloons, an open storybook, and blooming red phoenix flowers celebrating the end of school year.',
  },

  // ================= 36 WORD_BANK MISSING & REUSED WORDS =================
  {
    key: 'word-ba',
    group: 'words',
    prompt: 'A warm smiling Vietnamese father wearing a neat sky-blue shirt holding hands cheerfully with a happy toddler, cozy sunlit background.',
  },
  {
    key: 'word-ba-huyen',
    group: 'words',
    prompt: 'A loving smiling Vietnamese grandmother with silver hair in a neat bun wearing a warm traditional pastel blouse, gentle joyful expression.',
  },
  {
    key: 'word-co-hoi',
    group: 'words',
    prompt: 'A fresh vibrant tuft of lush emerald green meadow grass blades glistening with tiny sparkling morning dewdrops and a little ladybug.',
  },
  {
    key: 'word-co-huyen',
    group: 'words',
    prompt: 'A bright vibrant red flag with a centered crisp five-pointed golden star fluttering gracefully on a smooth wooden flagpole against a clear soft sky.',
  },
  {
    key: 'word-be-sac',
    group: 'words',
    prompt: 'An adorable rosy-cheeked Vietnamese toddler smiling joyfully with sparkling eyes wearing a cheerful yellow overalls outfit.',
  },
  {
    key: 'word-de-mu',
    group: 'words',
    prompt: 'A cute friendly white baby goat with tiny curved horns and a fluffy tail standing happily on a sunny green grassy hill.',
  },
  {
    key: 'word-me-nang',
    group: 'words',
    prompt: 'A gentle loving Vietnamese mother with a warm radiant smile holding a small bouquet of daisy flowers in a sunlit pastel tunic.',
  },
  {
    key: 'word-la-sac',
    group: 'words',
    prompt: 'A crisp vibrant emerald green tropical leaf with delicate sunlit veins and one sparkling clear morning raindrop resting on its surface.',
  },
  {
    key: 'word-ma-ngang',
    group: 'words',
    prompt: 'A funny friendly cute little white bedsheet ghost toy floating playfully with rosy cheeks and a cheerful goofy smile, completely gentle and non-scary for toddlers.',
  },
  {
    key: 'word-ma-sac',
    group: 'words',
    prompt: 'A close-up charming portrait of a happy smiling toddler pointing gently with one finger to their cute rosy pink chubby cheek.',
  },
  {
    key: 'word-ma-nga',
    group: 'words',
    prompt: 'A majestic friendly chestnut-brown pony horse with a flowing golden mane trotting happily across a sunlit green meadow.',
  },
  {
    key: 'word-bi',
    group: 'words',
    prompt: 'A joyful cluster of gleaming colorful glass marbles in sapphire blue, emerald green, and amber gold sparkling softly on a sunlit cream surface.',
  },
  {
    key: 'word-nghe',
    group: 'words',
    prompt: 'A curious adorable toddler smiling warmly while cupping one hand gently behind their ear listening to a cute little songbird singing musical notes nearby.',
  },
  {
    key: 'word-ke-hoi',
    group: 'words',
    prompt: 'A neat bright wooden school ruler and a cheerful yellow pencil drawing a straight crisp blue line on a clean cream notebook.',
  },
  {
    key: 'word-qua-huyen',
    group: 'words',
    prompt: 'A festive cheerful wrapped gift box in soft coral polka-dot paper tied neatly with a shiny golden silk bow ribbon.',
  },
  {
    key: 'word-cho-sac',
    group: 'words',
    prompt: 'An adorable fluffy golden-brown Vietnamese puppy dog with floppy ears wagging its tail happily with a big joyful smile.',
  },
  {
    key: 'word-pho-hoi',
    group: 'words',
    prompt: 'A steaming delicious ceramic bowl of authentic Vietnamese pho noodle soup with fragrant herbs, sliced scallions, lime wedge, and wooden chopsticks beside it.',
  },
  {
    key: 'word-gi-huyen',
    group: 'words',
    prompt: 'A whimsical colorful mystery surprise box slightly ajar with glowing golden sparkles, floating stars, and tiny toys peeking curiously out.',
  },
  {
    key: 'word-cap-nang',
    group: 'words',
    prompt: 'A cute sturdy sky-blue and honey-yellow children school backpack with neat front pockets and a tiny smiling star charm.',
  },
  {
    key: 'word-chum-huyen',
    group: 'words',
    prompt: 'A plump juicy cluster of glossy royal-purple grapes hanging from a small leafy green vine stem with sparkling dewdrops.',
  },
  {
    key: 'word-riu-huyen',
    group: 'words',
    prompt: 'A classic storybook wooden-handled woodcutter hatchet resting neatly beside stacked warm firewood logs in a sunny forest clearing.',
  },
  {
    key: 'word-muop-sac',
    group: 'words',
    prompt: 'Fresh vibrant green Vietnamese luffa gourds hanging gracefully on a sunlit garden trellis beside bright yellow blossoms.',
  },
  {
    key: 'word-gieng-sac',
    group: 'words',
    prompt: 'A charming traditional Vietnamese red-brick village water well with a neat wooden pulley and a splashing bucket of clear sparkling blue water.',
  },
  {
    key: 'word-quyen-hoi',
    group: 'words',
    prompt: 'A beautifully bound thick hardcover children picture book in warm coral and gold resting open slightly on a sunlit cream surface.',
  },
  {
    key: 'word-chuong',
    group: 'words',
    prompt: 'A gleaming golden brass school bell tied with a cheerful crimson ribbon ringing gently with tiny musical sparkles.',
  },
  {
    key: 'word-kien-sac',
    group: 'words',
    prompt: 'A cute cheerful little reddish-brown cartoon ant smiling happily while carrying a tiny green leaf along a sunlit twig.',
  },
  {
    key: 'word-dieu-huyen',
    group: 'words',
    prompt: 'A vibrant traditional Vietnamese crescent bamboo kite painted in coral, honey gold, and sky blue with fluttering ribbons soaring in a sunny breeze.',
  },
  {
    key: 'word-viet-sac',
    group: 'words',
    prompt: 'A cheerful child hand holding a smooth colorful fountain pen writing graceful looping blue curves across a crisp cream lined notebook.',
  },
  {
    key: 'word-thuyen-huyen',
    group: 'words',
    prompt: 'A charming wooden sailboat with a billowing warm cream-and-coral striped sail gliding peacefully across sparkling turquoise waves.',
  },
  {
    key: 'word-do-hoi',
    group: 'words',
    prompt: 'A joyful vibrant coral-red silk ribbon bow swirling playfully beside a ripe red strawberry and red ladybug showcasing the bright color red.',
  },
  {
    key: 'word-hong-huyen',
    group: 'words',
    prompt: 'A single lush blooming velvet pink garden rose with soft layered petals and fresh emerald green leaves.',
  },
  {
    key: 'word-sao',
    group: 'words',
    prompt: 'A radiant plump five-pointed golden star glowing warmly with tiny sparkling stardust swirls against a soft dreamy twilight blue cloud.',
  },
  {
    key: 'word-chim',
    group: 'words',
    prompt: 'A cheerful plump sky-blue and sunny-yellow little songbird perched on a blooming branch singing joyfully with fluttering wings.',
  },
  {
    key: 'word-cuu-huyen',
    group: 'words',
    prompt: 'An adorable fluffy cloud-white little sheep with a sweet smiling face standing happily on a sunlit green clover meadow.',
  },
  {
    key: 'word-yeu',
    group: 'words',
    prompt: 'A heartwarming scene of a smiling Vietnamese parent and child sharing a cozy tender hug surrounded by soft floating warm coral hearts and blossoms.',
  },
  {
    key: 'word-trang',
    group: 'words',
    prompt: 'A luminous serene golden full moon glowing softly beside fluffy silver clouds and twinkling little stars in a calm twilight sky.',
  },

  // ================= 3 WORLD DESTINATION LANDMARKS =================
  // ================= GÀ NẮNG: CÁC TƯ THẾ =================
  {
    key: 'mascot-ga-chi',
    group: 'mascot',
    prompt: 'A single chubby round yellow baby chick character with fluffy feathers, small tuft of feathers on top of the head, rosy pink cheeks, small orange beak, orange feet and a coral red knotted neckerchief, full body, alone on plain empty cream paper with only a tiny soft ground shadow, standing and stretching one wing out straight to the side to point at something, looking that way, eager open-beak smile.',
  },
  {
    key: 'mascot-ga-nghe',
    group: 'mascot',
    prompt: 'A single chubby round yellow baby chick character with fluffy feathers, small tuft of feathers on top of the head, rosy pink cheeks, small orange beak, orange feet and a coral red knotted neckerchief, full body, alone on plain empty cream paper with only a tiny soft ground shadow, standing and tilting its head, one wing cupped beside its head to listen carefully, eyes looking up, curious small smile.',
  },
  {
    key: 'mascot-ga-vui',
    group: 'mascot',
    prompt: 'A single chubby round yellow baby chick character with fluffy feathers, small tuft of feathers on top of the head, rosy pink cheeks, small orange beak, orange feet and a coral red knotted neckerchief, full body, alone on plain empty cream paper with only a tiny soft ground shadow, jumping high in the air with both wings raised, eyes closed in happy arcs, beak wide open cheering, a few small pieces of colorful confetti around.',
  },
  {
    key: 'mascot-ga-dong-vien',
    group: 'mascot',
    prompt: 'A single chubby round yellow baby chick character with fluffy feathers, small tuft of feathers on top of the head, rosy pink cheeks, small orange beak, orange feet and a coral red knotted neckerchief, full body, alone on plain empty cream paper with only a tiny soft ground shadow, standing with both wings held together in front of its chest, warm gentle encouraging smile, kind big open eyes looking at the viewer.',
  },
  {
    key: 'mascot-ga-ngu',
    group: 'mascot',
    prompt: 'A single chubby round yellow baby chick character with fluffy feathers, small tuft of feathers on top of the head, rosy pink cheeks, small orange beak, orange feet and a coral red knotted neckerchief, full body, alone on plain empty cream paper with only a tiny soft ground shadow, curled up asleep sitting on the ground with closed eyes, head resting on its folded wing, peaceful tiny smile.',
  },
  // ================= TRANH GỢI Ý CÂU ĐỐ (không vẽ đáp án) =================
  {
    key: 'riddle-chu-heo',
    group: 'riddle-hints',
    style: SCENERY_STYLE,
    prompt: 'An empty little farm pen with a low bamboo fence and a thatched roof: a cosy bed of golden straw with a big round hollow pressed in the middle, a long wooden feeding trough full of orange pumpkin chunks and green vegetables, a round brown mud puddle in front.',
  },
  {
    key: 'riddle-cai-tay',
    group: 'riddle-hints',
    style: SCENERY_STYLE,
    prompt: 'Still life on a wooden school desk: an open lined notebook with one messy dark blue ink smudge on its white page, beside it one small candy in a twisted striped wrapper and one small round white sticky rice cake on a green banana leaf.',
  },
  {
    key: 'riddle-but-chi',
    group: 'riddle-hints',
    style: SCENERY_STYLE,
    prompt: 'One small pile of thin curly brown wood shavings, long spiral ribbons of pale wood, and a sprinkle of grey dust, seen up close.',
  },
  {
    key: 'riddle-con-trau',
    group: 'riddle-hints',
    style: SCENERY_STYLE,
    prompt: 'Landscape of a wide flooded green rice paddy under a sunny sky, a trail of deep round hoof prints across the brown mud in front, a coil of thick rope hanging on a bamboo post.',
  },
  {
    key: 'riddle-con-ong',
    group: 'riddle-hints',
    style: SCENERY_STYLE,
    prompt: 'Still life of a small clay pot dripping with golden honey, surrounded by big bright pink and yellow blossoms, botanical painting.',
  },
  {
    key: 'riddle-ga-trong',
    group: 'riddle-hints',
    style: SCENERY_STYLE,
    prompt: 'Landscape of a big golden sunrise glowing behind the red tiled roofs of a quiet Vietnamese village, pink morning clouds and thin mist over the fields.',
  },
  {
    key: 'riddle-luoi-cay',
    group: 'riddle-hints',
    style: SCENERY_STYLE,
    prompt: 'Landscape of a brown field with long straight parallel furrows of freshly turned soil running to the horizon, a bowl of steaming white rice in the foreground.',
  },
  {
    key: 'riddle-hon-gach',
    group: 'riddle-hints',
    style: SCENERY_STYLE,
    prompt: 'A smooth rounded mud oven shaped like a dome with a warm orange fire glowing inside its opening and soft smoke rising from the top, a heap of wet red clay beside it.',
  },
  {
    key: 'toy-chong',
    group: 'toy-cards',
    style: SCENERY_STYLE,
    prompt: 'A four-bladed paper pinwheel on a bamboo stick with coral red, honey yellow, sky blue and jade green blades, one single large object filling the picture.',
  },
  {
    key: 'toy-trong',
    group: 'toy-cards',
    style: SCENERY_STYLE,
    prompt: 'A round coral red Vietnamese festival drum with a cream drumhead and two wooden sticks, one single large object filling the picture.',
  },
  {
    key: 'toy-den',
    group: 'toy-cards',
    style: SCENERY_STYLE,
    prompt: 'A golden five-pointed star lantern with a coral red frame and a red tassel, one single large object filling the picture.',
  },
  {
    key: 'toy-thuyen',
    group: 'toy-cards',
    style: SCENERY_STYLE,
    prompt: 'A little wooden sampan boat with a woven round canopy and one cream sail on soft blue water, one single large object filling the picture.',
  },
  {
    key: 'toy-chuong',
    group: 'toy-cards',
    style: SCENERY_STYLE,
    prompt: 'A golden bronze temple bell hanging from a small wooden stand, one single large object filling the picture.',
  },
  {
    key: 'toy-dieu',
    group: 'toy-cards',
    style: SCENERY_STYLE,
    prompt: 'A paper kite flying in a pale blue sky with white clouds: a wide curved wing like a bird, cream paper with coral red tips over thin bamboo ribs, a string going down and two long jade ribbon tails, one single large object filling the picture.',
  },
  {
    key: 'toy-tau-buom',
    group: 'toy-cards',
    style: SCENERY_STYLE,
    prompt: 'A big wooden Vietnamese sailing junk with two cream ribbed sails on soft teal waves, one single large object filling the picture.',
  },
  {
    key: 'toy-dinh-lang',
    group: 'toy-cards',
    style: SCENERY_STYLE,
    prompt: 'A Vietnamese village communal house with a curved coral red tile roof, a red arched bridge and a pink peach blossom tree, one single large object filling the picture.',
  },
  {
    key: 'lesson-garden',
    group: 'lesson-scene',
    style: SCENERY_STYLE,
    prompt: 'A country flower garden with coral, pink and honey yellow daisies on tall stems on both sides, low bamboo fence behind, soft green leaves. Wide storybook landscape seen from a child eye level. The upper half of the picture is only pale empty cream sky; everything painted stays low, in the bottom half, with a calm open meadow foreground.',
  },
  {
    key: 'lesson-pond',
    group: 'lesson-scene',
    style: SCENERY_STYLE,
    prompt: 'A calm village lotus pond seen close from its grassy bank. Clear turquoise blue water with gentle ripples fills the whole lower half of the picture from the left edge to the right edge, wide open empty water in the middle, no fish. A few small lotus leaves and one pink lotus only at the far left and far right edges. Behind the water a low row of round grey stones, soft green grass and a banana plant at one side. Wide storybook landscape. The upper third of the picture is only pale empty cream sky.',
  },
  {
    key: 'lesson-hill',
    group: 'lesson-scene',
    style: SCENERY_STYLE,
    prompt: 'Soft rounded green hills with a small kite far away, rice terraces, a big leafy tree at the right edge. Wide storybook landscape seen from a child eye level. The upper half of the picture is only pale empty cream sky; everything painted stays low, in the bottom half, with a calm open meadow foreground.',
  },
  {
    key: 'lesson-pavilion',
    group: 'lesson-scene',
    style: SCENERY_STYLE,
    prompt: 'A small Vietnamese village communal pavilion with curved red tile roof standing at the left edge, wooden steps, areca palms, brick path. Wide storybook landscape seen from a child eye level. The upper half of the picture is only pale empty cream sky; everything painted stays low, in the bottom half, with a calm open meadow foreground.',
  },
  {
    key: 'lesson-workshop',
    group: 'lesson-scene',
    style: SCENERY_STYLE,
    prompt: 'A small wooden toy maker house with red tile roof at the right edge, a low wooden bench with a paper star lantern, a bamboo pinwheel and a small drum on the grass. Wide storybook landscape seen from a child eye level. The upper half of the picture is only pale empty cream sky; everything painted stays low, in the bottom half, with a calm open meadow foreground.',
  },
  {
    key: 'lesson-bridge',
    group: 'lesson-scene',
    style: SCENERY_STYLE,
    prompt: 'A small curved wooden bridge over a narrow stream in the middle, bamboo grove at the left edge, small rocks, water lilies. Wide storybook landscape seen from a child eye level. The upper half of the picture is only pale empty cream sky; everything painted stays low, in the bottom half, with a calm open meadow foreground.',
  },
  {
    key: 'play-leaf',
    group: 'lesson-piece',
    style: SCENERY_STYLE,
    prompt: 'One single large round lotus leaf floating flat, seen from the side and slightly above so it looks like a wide oval, fresh green with soft pale veins from the centre and a slightly raised rim, one small notch. One single object in the middle on plain empty cream paper, no water, no flower, no shadow.',
  },
  {
    key: 'play-koi',
    group: 'lesson-piece',
    style: SCENERY_STYLE,
    prompt: 'One single happy orange and white koi carp leaping, whole body seen from the side and curved like an arch, head on the right pointing down, tail on the left, big friendly eye, fins spread. One single object in the middle on plain empty cream paper, no water, no splash, no drops, no shadow.',
  },
  {
    key: 'play-kite',
    group: 'lesson-piece',
    style: SCENERY_STYLE,
    prompt: 'One single simple diamond shaped paper kite, coral red and honey yellow with a wooden cross and two green ribbon tails hanging down at the left, seen from the front. One single object in the middle on plain empty cream paper, no sky, no clouds, no string, no shadow.',
  },
  {
    key: 'journey-sprout',
    group: 'journey',
    style: SCENERY_STYLE,
    prompt: 'One tiny young plant sprout with two small fresh green leaves in a small tuft of short grass, one single object in the middle on plain empty cream paper.',
  },
  {
    key: 'journey-bud',
    group: 'journey',
    style: SCENERY_STYLE,
    prompt: 'One small low flower clump: green leaves and three closed coral pink flower buds on short stems, in a small tuft of short grass, one single object in the middle on plain empty cream paper.',
  },
  {
    key: 'journey-bloom',
    group: 'journey',
    style: SCENERY_STYLE,
    prompt: 'One small low flower clump in full bloom: seven wide open coral red, pink and honey yellow daisy flowers on short stems with lush green leaves, in a small tuft of short grass, one single object in the middle on plain empty cream paper.',
  },
  // ================= 24 BÀI THƠ (POEMS): never name the poem in a prompt, the model paints it as lettering =================
  {
    key: 'poem-dung-dang',
    group: 'poems',
    prompt: 'Three happy Vietnamese toddlers walking hand in hand along a sunny village path, swinging their arms, a small brown goat, a green toad and a golden hen walking beside them.',
  },
  {
    key: 'poem-keo-cua',
    group: 'poems',
    prompt: 'A smiling young father sits cross-legged on a straw mat with his laughing toddler daughter safely in his lap, his arms around her, gently rocking side to side together, two small empty rice bowls and a smooth round wooden log beside them.',
  },
  {
    key: 'poem-chi-chi',
    group: 'poems',
    prompt: 'A smiling mother holding out one open hand flat, and a laughing little boy touching the middle of her palm with one pointing finger, sitting close together on a straw mat, a small red toy horse beside them.',
  },
  {
    key: 'poem-nu-na',
    group: 'poems',
    prompt: 'Four cheerful Vietnamese toddlers sitting side by side on a mat with their clean pink bare feet stretched forward in a row, a small red drum and little paper flags beside them.',
  },
  {
    key: 'poem-lay-troi',
    group: 'poems',
    prompt: 'A joyful child in a leaf hat raising both open hands to soft rain falling over a green rice field, a brown water buffalo and a bowl of steaming white rice, big friendly rain cloud.',
  },
  {
    key: 'poem-con-cong',
    group: 'poems',
    prompt: 'One proud blue and green peacock dancing on a mossy tree branch, its large round tail fully spread like a fan, big green leaves around.',
  },
  {
    key: 'poem-mua-ti-tach',
    group: 'poems',
    prompt: 'One happy little green frog jumping with wide open arms in a puddle, big soft raindrops, a tiny yellow bird sheltering under a leaf.',
  },
  {
    key: 'poem-ga-goi-mat-troi',
    group: 'poems',
    prompt: 'One red and golden rooster in clean side profile crowing with an open beak on top of a round straw stack, one single green tail behind it, a big smiling rising sun, a small country house and a green tree, early morning.',
  },
  {
    key: 'poem-con-voi',
    group: 'poems',
    prompt: 'One cute round grey baby elephant walking to the right, trunk stretched out in front, small tail behind, on soft green grass.',
  },
  {
    key: 'poem-con-meo',
    group: 'poems',
    prompt: 'One orange striped cat climbing high up a very thin tall areca palm tree, holding the middle of the trunk with all four paws far above the ground, the trunk is slender like a bamboo pole, perfectly straight, smooth green grey with thin rings, a small crown of feathery leaves at the very top and a cluster of many tiny olive sized green nuts under the crown, a little grey mouse with a small shopping basket walking away on the grass below.',
  },
  {
    key: 'poem-ba-cong',
    group: 'poems',
    prompt: 'A kind old grandmother with silver hair in a bun, coral blouse and a gently bent back, walking in soft rain, holding one big round green lotus leaf over her head like an umbrella by its long thin plain smooth green stalk, and one cute orange pink shrimp with a friendly smiling face, small black eyes and long whiskers walking upright beside her and holding her hand.',
  },
  {
    key: 'poem-ganh-ganh',
    group: 'poems',
    prompt: 'A little girl running happily with a bamboo shoulder pole and two round baskets, one full of firewood and one full of white sticky rice, small green mountains behind.',
  },
  {
    key: 'poem-ong-giang',
    group: 'poems',
    prompt: 'A big round golden smiling full moon floating low above a small village yard at dusk, a low wooden table with a bowl of sticky rice, a clay pot and a square green leaf wrapped rice cake.',
  },
  {
    key: 'poem-tha-dieu',
    group: 'poems',
    prompt: 'A child standing on a golden rice field looking up, flying a large diamond shaped coral red kite with long tails high in a wide pale blue sky.',
  },
  {
    key: 'poem-den-dom-dom',
    group: 'poems',
    prompt: 'One cute firefly flying to the left at night, side view: a round smiling brown face with two short antennae, a small coral red collar behind the head, a long dark brown beetle body with closed brown wing cases and two see-through wings raised above, six thin legs under the chest, and at the far right end of the body a round tail bulb glowing bright yellow with a soft golden halo, the only light on the insect, above a round blue pond, a little snail asleep on a green leaf at the grassy edge, white jasmine flowers, soft deep blue evening sky with a few stars.',
    // The model leaves a paper margin around a night sky; this share of each side is cut off.
    trim: 0.11,
  },
  {
    key: 'poem-tham-ba',
    group: 'poems',
    prompt: 'A smiling grandmother sitting on a porch step fanning her grandchild with a paper fan, a bunch of yellow bananas hanging from the eaves, an orange cat and a brown hen in the sunny yard.',
  },
  {
    key: 'poem-thang-bom',
    group: 'poems',
    prompt: 'A cheerful barefoot village boy in simple brown clothes holding a big palm leaf fan and laughing, facing a stout rich old Vietnamese village landlord who wears a round black turban wrapped around his hair, a thin black moustache with a small goatee and a long dark purple brocade tunic with white trousers, the landlord offers a small ball of white sticky rice on a green leaf, water buffaloes far behind.',
  },
  {
    key: 'poem-trong-dam',
    group: 'poems',
    prompt: 'One big open pure white lotus flower, all petals snowy white with soft pale green shading, a ring of bright golden yellow stamens around a plain yellow seed pod without any face, rising above wide green lotus leaves in a calm blue pond under a soft light blue sky that fills the whole picture, seen up close, two small white buds.',
  },
  {
    key: 'poem-con-kien',
    group: 'poems',
    prompt: 'One small friendly red ant with big eyes walking along a short broken banyan tree branch and looking at its cut end, big round leaves.',
  },
  {
    key: 'poem-trau-oi',
    group: 'poems',
    prompt: 'A gentle farmer patting the head of a big kind grey water buffalo beside a wooden plough in a wet green rice field at sunrise.',
  },
  {
    key: 'poem-cay-dong',
    group: 'poems',
    prompt: 'A farmer in a conical hat walking behind a wooden plough pulled by one big water buffalo across a wet brown rice field under a bright noon sun, and in the bottom corner one small white bowl of cooked rice on a green banana leaf.',
  },
  {
    key: 'poem-ve-trai-cay',
    group: 'poems',
    prompt: 'A cheerful group of five kinds of fruit standing side by side, every single fruit has its own small smiling face with two dot eyes and rosy cheeks: a bunch of round pinkish red lychees with green leaves, one golden pineapple, one striped green watermelon, one very large oval pale green jackfruit with fine small bumps on its skin, one bunch of yellow bananas.',
  },
  {
    key: 'poem-trang-di-cung-em',
    group: 'poems',
    prompt: 'A smiling grandmother and a little girl holding hands, walking together across a wide bamboo bridge with handrails at night, the girl carrying a small round paper lantern, a big soft yellow full moon just above them, calm blue evening sky.',
  },
  {
    key: 'poem-oc-sen-di-hoc',
    group: 'poems',
    prompt: 'One smiling snail with a tiny school backpack on its spiral shell crawling across a dewy green field, a yellow butterfly flying beside it, a small red roofed school far away.',
  },
  {
    key: 'poem-field-wide',
    group: 'poem-field',
    style: SCENERY_STYLE,
    size: [1344, 896],
    prompt: 'Wide open landscape: a very large empty pale cream and soft blue sky filling the upper three quarters, a low band of golden ripe rice field with green paths and one small clump of bamboo at the far left along the bottom, tiny far hills, no kites, no birds, no people, no houses.',
  },
  {
    key: 'poem-field-tall',
    group: 'poem-field',
    style: SCENERY_STYLE,
    size: [896, 1344],
    prompt: 'Tall open landscape painted to every edge of the sheet, without any margin or frame: a very large empty pale cream and soft blue sky filling the upper three quarters, a low band of golden ripe rice field with green paths and one small clump of bamboo at the far left along the bottom, tiny far hills, no kites, no birds, no people, no houses.',
  },
  {
    key: 'poem-drum',
    group: 'poem-field',
    style: SCENERY_STYLE,
    prompt: 'One single round Vietnamese red lacquer festival drum seen from the front and slightly above, large cream drum skin on top, golden studs around the rim, on a low wooden stand. One single object in the middle on plain empty cream paper, no sticks, no shadow.',
  },
  {
    key: 'world-reading',
    group: 'world',
    prompt: 'A magical cozy Vietnamese storybook reading pavilion shaped like a giant open hardcover picture book with a little lantern, blooming lotus pond, and fluttering butterflies.',
  },
  {
    key: 'world-tones',
    group: 'world',
    prompt: 'A joyful sunlit emerald rolling musical hill with a whimsical rainbow rollercoaster path shaped like gentle rising and dipping waves, floating wooden chimes and smiling bluebirds.',
  },
  {
    key: 'world-workshop',
    group: 'world',
    prompt: 'A charming sunlit wooden Vietnamese toy craft workshop cottage filled with colorful painted wooden blocks, spinning paper pinwheels, tiny sailboat models, and warm craft tools.',
  },

  // ================= HÌNH NHỎ, CHỖ TRỐN VÀ NHẠC CỤ CỦA ĐỒNG THƠ =================
  ...POEM_PICTURE_BRIEFS,
];

function loadApiKeys() {
  const sources = [
    resolve(ROOT, '.env'),
    '/Users/leo/Workspace/KhaiTruong/.env',
    '/Users/leo/Workspace/Personal/reflow/.env',
    '/Users/leo/Workspace/tuvi-battu/.env',
  ];
  const keys = [];
  const seen = new Set();
  const keyNames = new Set(['GOOGLE_API_KEY', 'GOOGLE_API_KEY_2', 'GOOGLE_API_KEY_3', 'GEMINI_API_KEY']);

  for (const k of keyNames) {
    const envVal = process.env[k]?.trim();
    if (envVal && !seen.has(envVal)) {
      seen.add(envVal);
      keys.push({ label: `env:${k}`, value: envVal });
    }
  }

  for (const src of sources) {
    if (!existsSync(src)) continue;
    const raw = readFileSync(src, 'utf8');
    for (const line of raw.split(/\r?\n/)) {
      const s = line.trim();
      if (!s || s.startsWith('#') || !s.includes('=')) continue;
      const eq = s.indexOf('=');
      const k = s.slice(0, eq).trim();
      let v = s.slice(eq + 1).trim();
      if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
        v = v.slice(1, -1);
      }
      if (keyNames.has(k) && v && !seen.has(v)) {
        seen.add(v);
        keys.push({ label: `${src.split('/').slice(-2, -1)[0]}:${k}`, value: v });
      }
    }
  }
  return keys;
}

function parseCli(argv) {
  const opts = { only: null, group: 'all', force: false, concurrency: 3 };
  for (const arg of argv) {
    if (arg.startsWith('--only=')) {
      opts.only = new Set(arg.slice(7).split(',').map((s) => s.trim()).filter(Boolean));
    } else if (arg.startsWith('--group=')) {
      opts.group = arg.slice(8).trim();
    } else if (arg === '--force') {
      opts.force = true;
    } else if (arg.startsWith('--concurrency=')) {
      opts.concurrency = Math.max(1, Math.min(6, Number(arg.slice(14)) || 3));
    }
  }
  return opts;
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function generateSingleImage(brief, keys, startKeyIdx) {
  const fullPrompt = `${brief.prompt} ${brief.style ?? MASTER_STYLE}`;
  let lastErr = 'unknown error';

  for (let mIdx = 0; mIdx < MODELS.length; mIdx++) {
    const model = MODELS[mIdx];
    for (let kOffset = 0; kOffset < keys.length; kOffset++) {
      const keyObj = keys[(startKeyIdx + kOffset) % keys.length];
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${keyObj.value}`;

      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          const resp = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            signal: AbortSignal.timeout(45000),
            body: JSON.stringify({
              contents: [{ parts: [{ text: fullPrompt }] }],
              generationConfig: {
                responseModalities: ['IMAGE'],
              },
            }),
          });

          if (resp.status === 429 || resp.status >= 500) {
            const txt = await resp.text().catch(() => '');
            lastErr = `${model}@${keyObj.label} HTTP ${resp.status}: ${txt.slice(0, 120)}`;
            await sleep(attempt === 0 ? 1800 : 3500);
            continue;
          }

          if (!resp.ok) {
            const txt = await resp.text().catch(() => '');
            lastErr = `${model}@${keyObj.label} HTTP ${resp.status}: ${txt.slice(0, 140)}`;
            break; // try next key/model
          }

          const json = await resp.json();
          const parts = json?.candidates?.[0]?.content?.parts || [];
          const imgPart = parts.find((p) => p?.inlineData?.data);
          if (!imgPart) {
            lastErr = `${model}@${keyObj.label} returned no image inlineData`;
            break;
          }

          const mime = imgPart.inlineData.mimeType || 'image/png';
          const ext = mime.includes('jpeg') || mime.includes('jpg') ? 'jpg' : 'png';
          const buf = Buffer.from(imgPart.inlineData.data, 'base64');
          if (buf.length < 8000) {
            lastErr = `${model}@${keyObj.label} image too small (${buf.length} bytes)`;
            break;
          }
          return { buf, ext, model, keyLabel: keyObj.label };
        } catch (err) {
          lastErr = `${model}@${keyObj.label} ${err?.message || err}`;
          await sleep(1500);
        }
      }
    }
  }

  throw new Error(`Failed to generate ${brief.key}: ${lastErr}`);
}

async function convertToWebp(buf, ext, outWebp) {
  const workDir = join(tmpdir(), `vanvui-img-${Date.now()}-${Math.random().toString(36).slice(2)}`);
  mkdirSync(workDir, { recursive: true });
  const rawFile = join(workDir, `src.${ext}`);
  try {
    writeFileSync(rawFile, buf);
    mkdirSync(dirname(outWebp), { recursive: true });
    await execFileAsync('cwebp', ['-quiet', '-q', '84', '-resize', '640', '0', rawFile, '-o', outWebp], {
      timeout: 20000,
    });
    const sz = statSync(outWebp).size;
    if (sz < 4000) throw new Error(`Converted WebP too small (${sz} bytes)`);
    return sz;
  } finally {
    rmSync(workDir, { recursive: true, force: true });
  }
}

async function runPool(items, concurrency, fn) {
  let idx = 0;
  async function worker() {
    while (idx < items.length) {
      const i = idx++;
      await fn(items[i], i);
    }
  }
  await Promise.all(Array.from({ length: Math.min(concurrency, items.length) }, () => worker()));
}

async function main() {
  if (process.argv.includes('--dump-json')) {
    process.stdout.write(JSON.stringify({ masterStyle: MASTER_STYLE, briefs: ILLUSTRATION_BRIEFS }));
    return;
  }
  const cli = parseCli(process.argv.slice(2));
  const keys = loadApiKeys();
  if (keys.length === 0) {
    console.error('No Google/Gemini API keys found.');
    process.exit(1);
  }

  let targets = ILLUSTRATION_BRIEFS;
  if (cli.only) {
    targets = targets.filter((b) => cli.only.has(b.key));
  } else if (cli.group !== 'all') {
    targets = targets.filter((b) => b.group === cli.group);
  }

  if (targets.length === 0) {
    console.error('No illustration briefs matched filter.');
    process.exit(1);
  }

  mkdirSync(OUT_DIR, { recursive: true });
  const pending = targets.filter((b) => {
    const out = resolve(OUT_DIR, `${b.key}.webp`);
    return cli.force || !existsSync(out) || statSync(out).size < 4000;
  });

  console.log(
    `[illustrations] keys=${keys.length} | targets=${targets.length} | pending=${pending.length} | cached=${targets.length - pending.length} | concurrency=${cli.concurrency}`
  );

  let done = 0;
  const failures = [];
  await runPool(pending, cli.concurrency, async (brief, idx) => {
    const outWebp = resolve(OUT_DIR, `${brief.key}.webp`);
    try {
      const { buf, ext, model } = await generateSingleImage(brief, keys, idx);
      const sz = await convertToWebp(buf, ext, outWebp);
      done += 1;
      console.log(
        `  [${done}/${pending.length}] ✅ ${brief.key}.webp (${(sz / 1024).toFixed(1)} KB via ${model})`
      );
    } catch (err) {
      failures.push(`${brief.key}: ${err.message}`);
      console.error(`  ❌ ${brief.key}: ${err.message}`);
    }
  });

  console.log(`[illustrations] DONE: ok=${done}/${pending.length}, failed=${failures.length}`);
  if (failures.length > 0) {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
