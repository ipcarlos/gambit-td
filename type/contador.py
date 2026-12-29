"""Original tabular figures for Gambit TD. Source outlines use the top-left origin.
Regenerate the checked-in WOFF2 with Python 3 and fonttools[woff].
"""
from pathlib import Path
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.pens.transformPen import TransformPen
from fontTools.svgLib.path import parse_path

ROOT = Path(__file__).resolve().parents[1]
UPM = 1000
CAP = 720
STEP = 570

# The waist is slightly high. Round digits overshoot the baseline and cap line.
shapes = {
"0": """
 M 285 -12 Q 523 -12 523 249 L 523 471 Q 523 732 285 732
 Q 47 732 47 471 L 47 249 Q 47 -12 285 -12 Z
 M 285 104 Q 180 104 180 242 L 180 478 Q 180 616 285 616
 Q 390 616 390 478 L 390 242 Q 390 104 285 104 Z""",
"1": """
 M 76 129 L 258 0 H 373 V 608 H 499 V 720 H 85 V 608 H 239 V 157
 L 114 238 Z""",
"2": """
 M 37 190 Q 64 -12 289 -12 Q 392 -12 454 43 Q 516 98 516 194
 Q 516 300 425 400 L 229 608 H 524 V 720 H 46 V 624 L 305 338
 Q 381 256 381 194 Q 381 103 285 103 Q 185 103 162 215 Z""",
"3": """
 M 50 0 H 504 V 94 L 332 299 Q 516 320 516 502
 Q 516 732 270 732 Q 80 732 32 558 L 153 526 Q 178 617 274 617
 Q 382 617 382 508 Q 382 404 260 404 H 174 V 322 L 343 113 H 50 Z""",
"4": """
 M 258 0 H 395 L 180 435 H 330 V 279 L 456 221 V 435 H 536 V 546 H 456 V 720
 H 324 V 546 H 34 V 449 Z""",
"5": """
 M 87 0 H 498 V 114 H 201 L 189 281 Q 236 248 306 248
 Q 522 248 522 478 Q 522 732 274 732 Q 73 732 33 558 L 159 528
 Q 179 618 276 618 Q 387 618 387 488 Q 387 356 278 356
 Q 212 356 169 408 L 58 392 Z""",
"6": """
 M 492 0 L 280 250 Q 302 243 326 243 Q 527 243 527 475
 Q 527 732 284 732 Q 43 732 43 477 Q 43 342 133 224
 L 305 0 Z
 M 286 353 Q 175 353 175 482 Q 175 620 285 620
 Q 396 620 396 482 Q 396 353 286 353 Z""",
"7": """
 M 42 0 H 535 V 92 L 405 360 H 492 V 444 H 368 L 246 720 H 96 L 228 444
 H 119 V 360 H 264 L 383 117 H 42 Z""",
"8": """
 M 285 -12 Q 506 -12 506 178 Q 506 290 408 339
 Q 529 391 529 518 Q 529 732 285 732 Q 41 732 41 518
 Q 41 391 162 339 Q 64 290 64 178 Q 64 -12 285 -12 Z
 M 285 93 Q 193 93 193 190 Q 193 280 285 280 Q 377 280 377 190 Q 377 93 285 93 Z
 M 285 390 Q 174 390 174 505 Q 174 622 285 622 Q 396 622 396 505 Q 396 390 285 390 Z""",
"+": "M 51 310 H 231 V 125 H 339 V 310 H 519 V 417 H 339 V 603 H 231 V 417 H 51 Z",
"×": "M 66 218 L 143 140 L 285 286 L 427 140 L 504 218 L 360 363 L 504 508 L 427 586 L 285 440 L 143 586 L 66 508 L 210 363 Z",
"−": "M 58 308 H 512 V 416 H 58 Z",
"/": "M 307 -46 H 413 L 101 795 H -5 Z",
".": "M 117 577 Q 193 577 193 655 Q 193 730 117 730 Q 41 730 41 655 Q 41 577 117 577 Z",
"∞": """
 M 476 275 Q 594 105 719 105 Q 934 105 934 360 Q 934 615 719 615
 Q 594 615 476 445 Q 358 615 233 615 Q 18 615 18 360 Q 18 105 233 105 Q 358 105 476 275 Z
 M 409 360 Q 306 208 233 208 Q 132 208 132 360 Q 132 512 233 512 Q 306 512 409 360 Z
 M 543 360 Q 646 512 719 512 Q 820 512 820 360 Q 820 208 719 208 Q 646 208 543 360 Z""",
}
shapes["9"]=shapes["6"]
advances={"/":408, ".":234, "∞":952}
names={str(i):name for i,name in enumerate("zero one two three four five six seven eight nine".split())}
names.update({"+":"plus","×":"multiply","−":"minus","/":"slash",".":"period","∞":"infinity"})
order=[".notdef","space",*names.values()]
glyphs={name: TTGlyphPen(None).glyph() for name in order[:2]}
metrics={name:(STEP,0) for name in order[:2]}
for code,name in names.items():
    pen=TTGlyphPen(None)
    transform=(-1,0,0,1,STEP,0) if code=="9" else (1,0,0,-1,0,CAP)
    parse_path(shapes[code],TransformPen(pen, transform))
    gl=pen.glyph()
    gl.recalcBounds(None)
    glyphs[name]=gl
    metrics[name]=(advances.get(code,STEP),gl.xMin)
font=FontBuilder(UPM,isTTF=True)
font.setupGlyphOrder(order)
font.setupCharacterMap({32:"space", **{ord(c):v for c,v in names.items()}})
font.setupGlyf(glyphs)
font.setupHorizontalMetrics(metrics)
font.setupHorizontalHeader(ascent=860,descent=-140,lineGap=0)
font.setupNameTable(dict(familyName="Gambit TD Contador",styleName="Bold",fullName="Gambit TD Contador Bold",
    uniqueFontIdentifier="GambitTD-Contador-Bold-1.0",psName="GambitTDContador-Bold",version="Version 1.0"))
font.setupOS2(version=4,sTypoAscender=860,sTypoDescender=-140,sTypoLineGap=0,usWinAscent=860,usWinDescent=140,
    sxHeight=520,sCapHeight=CAP,usWeightClass=700,fsSelection=0xa0)
font.setupPost()
font.font['head'].macStyle=1
font.font['head'].created=font.font['head'].modified=3881347200
font.font.recalcTimestamp=False
font.font.flavor="woff2"
font.save(ROOT / 'assets' / 'contador.woff2')

