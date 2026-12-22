"""Merges woff2 subsets of one font weight into a single TrueType file. Called by native-fonts.mjs."""
import os
import sys
import tempfile

from fontTools.merge import Merger
from fontTools.ttLib import TTFont

out, postscript_name, *inputs = sys.argv[1:]
with tempfile.TemporaryDirectory() as work:
    plain = []
    for index, source in enumerate(inputs):
        font = TTFont(source)
        font.flavor = None
        target = os.path.join(work, f"{index}.ttf")
        font.save(target)
        plain.append(target)
    merged = Merger().merge(plain)
    # The source fonts split every accented letter into base + combining mark (feature `ccmp`) and
    # then place the mark with anchors. Merging the subsets loses those anchors, so the marks land
    # beside the letter ("be´" for "bé"). Switching `ccmp` off keeps the ready-made accented glyphs,
    # which are drawn correctly. Text must therefore be in composed form (NFC), as the engine's is.
    if "GSUB" in merged:
        for feature in merged["GSUB"].table.FeatureList.FeatureRecord:
            if feature.FeatureTag == "ccmp":
                feature.Feature.LookupListIndex = []
                feature.Feature.LookupCount = 0
    for record in merged["name"].names:
        if record.nameID == 6:
            record.string = postscript_name
    merged.save(out)

check = TTFont(out)
cmap = check.getBestCmap()
needed = "aăâbcdđeêghiklmnoôơpqrstuưvxyAĂÂĐÊÔƠƯàáảãạằắẳẵặầấẩẫậèéẻẽẹềếểễệìíỉĩịòóỏõọồốổỗộờớởỡợùúủũụừứửữựỳýỷỹỵ0123456789.,!?·"
missing = [ch for ch in needed if ord(ch) not in cmap]
print(f"{os.path.basename(out)}: {len(cmap)} characters, missing {missing or 'none'}")
if missing:
    sys.exit(1)
