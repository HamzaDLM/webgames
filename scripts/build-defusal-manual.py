"""Build the deployable, fictional DP-10 manual. Requires reportlab and DejaVu Sans.
Run: python3 scripts/build-defusal-manual.py
The checked-in PDF is served directly; Python is not needed to run the game.
"""
from pathlib import Path
from math import cos, sin, pi
import shutil
from reportlab.pdfgen import canvas
from reportlab.lib.colors import HexColor
from reportlab.lib.styles import ParagraphStyle
from reportlab.platypus import Paragraph
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'output/pdf/defusal-field-manual.pdf'
OUT.parent.mkdir(parents=True, exist_ok=True)
font = Path('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf')
if not font.exists():
    raise SystemExit('Install DejaVu Sans to render the glyph reference plate.')
pdfmetrics.registerFont(TTFont('Glyphs', str(font)))
W, H = 595.28, 841.89
INK, RED, PAPER = HexColor('#202a35'), HexColor('#8b302b'), HexColor('#f6f2e8')
c = canvas.Canvas(str(OUT), pagesize=(W, H), pageCompression=1, invariant=1)
c.setTitle('Defusal Protocol | Technical Field Manual DP-10.1')
c.setAuthor('Common Room - fictional Bureau of Technical Investigation')
c.setSubject('Defusal Protocol game rules. Fictional training document, not a real agency publication.')
body = ParagraphStyle('body', fontName='Times-Roman', fontSize=11.4, leading=16.5, textColor=INK, spaceAfter=12)
small = ParagraphStyle('small', parent=body, fontSize=10.4, leading=14.5)
y = 0

def base(page, section):
    global y
    c.setFillColor(PAPER); c.rect(0,0,W,H,fill=1,stroke=0)
    c.setStrokeColor(HexColor('#dcd6c7')); c.setLineWidth(.5)
    c.line(45, 786, W-45, 786); c.line(45, 56, W-45, 56)
    c.setFillColor(INK); c.setFont('Helvetica-Bold',8)
    c.drawString(45,802,'BUREAU OF TECHNICAL INVESTIGATION')
    c.setFont('Courier',8); c.drawRightString(W-45,802,'DP-10.1 / CONTROLLED COPY')
    c.setFont('Helvetica',7.4)
    c.drawString(45,41,'COMMON ROOM  /  FICTIONAL TRAINING DOCUMENT')
    c.drawRightString(W-45,41,f'{section.upper()}   |   {page:02d} / 07')
    y = 752

def label(text):
    global y
    c.setFillColor(RED); c.setFont('Courier-Bold',9); c.drawString(49,y,text); y-=27

def title(text, sub):
    global y
    c.setFillColor(INK); c.setFont('Times-Bold',25); c.drawString(49,y,text); y-=25
    c.setFont('Helvetica',9); c.drawString(49,y,sub); y-=33

def para(n, text, style=body):
    global y
    p = Paragraph(f'<b>{n}</b>  {text}' if n else text,style)
    _, h = p.wrap(W-98,700)
    if y-h < 80: raise RuntimeError(f'Page overflow at paragraph {n}: {y-h}')
    p.drawOn(c,49,y-h); y-=h+13

def note(text):
    global y
    c.setStrokeColor(RED); c.setLineWidth(1); c.line(49,y,W-49,y); y-=18
    para('',text,small)

def seal(x,y,r):
    c.saveState(); c.setStrokeColor(INK); c.setFillColor(INK)
    for rr in (r,r-5,r-20): c.setLineWidth(1 if rr==r else .5); c.circle(x,y,rr,stroke=1,fill=0)
    for i in range(16):
        a=i*pi/8; c.circle(x+(r-12)*cos(a),y+(r-12)*sin(a),1.2,fill=1,stroke=0)
    p=c.beginPath(); p.moveTo(x-25,y+21); p.lineTo(x+25,y+21); p.lineTo(x+21,y-14);p.lineTo(x,y-31);p.lineTo(x-21,y-14);p.close()
    c.drawPath(p,stroke=1,fill=0)
    c.setFont('Times-Bold',19);c.drawCentredString(x,y-1,'BTI')
    c.setFont('Helvetica',5);c.drawCentredString(x,y-11,'TECHNICAL DIVISION'); c.restoreState()

base(1,'Transmittal')
seal(W/2,672,67)
y=567
label('OFFICE OF FIELD OPERATIONS  /  SPECIAL DEVICES SECTION')
y-=12
c.setFillColor(INK);c.setFont('Times-Bold',36);c.drawString(49,y,'DEFUSAL');y-=39;c.drawString(49,y,'PROTOCOL');y-=28
c.setFont('Helvetica',12);c.drawString(49,y,'Technical field manual');y-=37
c.setStrokeColor(INK);c.line(49,y,W-49,y);y-=27
for key,value in [('FILE','DP-10 / FINAL PROTOCOL'),('ISSUE','Revision 10.1 - operational copy'),('DISTRIBUTION','Assigned technical reader and field operator')]:
    c.setFont('Courier-Bold',8.5);c.drawString(49,y,key);c.setFont('Courier',8.5);c.drawString(146,y,value);y-=21
y-=13
para('MEMORANDUM', 'This issuance establishes the identification, communication and intervention procedures for the Final Protocol training apparatus. The assigned reader shall retain this volume throughout the exercise and furnish instructions only after the reported evidence has been reconciled with the applicable provisions.')
para('', 'The case file is intentionally organized by administrative subject. A technical section may incorporate a definition or exhibit filed elsewhere. Local recollection, panel position and an incomplete reading of a condition are not substitutes for the full procedure.')
c.saveState();c.translate(438,132);c.rotate(-7);c.setStrokeColor(RED);c.setFillColor(RED);c.setLineWidth(1.6);c.rect(-89,-19,178,38);c.setFont('Courier-Bold',15);c.drawCentredString(0,-5,'CONTROLLED COPY');c.restoreState()
c.setFillColor(INK);c.setFont('Helvetica',8);c.drawString(49,109,'Training apparatus: EIGHT PANELS');c.drawString(49,95,'Fictional agency. Game use only.');c.showPage()

base(2,'General orders');label('SECTION I  /  ADMINISTRATION AND FIELD CONDUCT')
title('Authority & scope','Routing: operations personnel / technical reader / shift supervisor')
para('1.01', 'Final Protocol is a two-person exercise. The field operator observes and manipulates the apparatus; the technical reader holds this publication. In a solo test, one person may undertake both duties. Opening this file does not suspend the apparatus clock. The exercise permits twelve minutes for eight panels. Completion requires every panel to be secured. The third strike, or expiry of the clock, terminates the exercise.')
para('1.02', 'Before an instruction is issued, the operator shall report the panel identifier, the rule designation printed on that panel and its current evidence. A panel identifier is a persistent reference, such as A3; its position in the case is not. A solved panel releases a numeric output. A Linked panel remains unavailable until its named prerequisite has been secured. Record the released output against the prerequisite identifier, not against the panel occupying its former location.')
para('1.03', 'A Serial designation invokes the terminal numeral of the device serial identifier. A Linked designation invokes a prerequisite output wherever the relevant technical section directs. These are distinct records. Neither a battery count nor a panel identifier supplies an arithmetic value unless expressly specified. Definitions for parity and the two reduction operations are retained in Section VI, page 7.')
para('1.04', 'Spatial relocation and wire retuning may occur without an on-screen notice. The actual change is applied after an evaluated operator submission. Up to four changes may occur. The submitted panel is evaluated before the change. Panel identifiers, solved outputs and accepted sequence progress survive relocation. An untouched, unsolved wire panel other than the panel just operated may receive new colors. Before issuing a cut instruction, verify that the recorded colors still match the current assembly.')
para('1.05', 'The operator shall report whether a response was accepted, secured or penalized. Acceptance of an intermediate glyph or memory response does not itself establish that the panel is secured. A rejected stale observation requires a fresh reading; it does not add a strike. A wrong evaluated answer does. Opening a panel and reading evidence are not answer submissions.')
para('1.06', 'The technical register is filed as follows: conductor assemblies, Section II (page 3); symbolic relays, Section III (page 4); sequential registers, Section IV (page 5); weighted banks, Section V (page 6); definitions and identification exhibit, Section VI (page 7). The register identifies subjects, not answers. Read the applicable section in conjunction with all incorporated provisions.')
c.showPage()

base(3,'Conductor assemblies');label('SECTION II  /  SIGNAL WIRES')
title('Conductor disposition','Applicability: numbered colored conductors with individual cut controls')
para('2.01', 'A conductor is identified by its printed numeric label. The uppermost conductor is not necessarily the lowest-labeled conductor, and a change of position does not change a label. Establish an inventory of currently intact conductors before applying this section. Previously cut conductors are excluded from every candidate set below, including all fallback sets.')
para('2.02', 'For a panel designated Serial, establish the reference value from the terminal serial numeral described in 1.03. For a panel designated Linked, obtain the output released by the prerequisite panel named on the current assembly, and substitute that output for the serial numeral in this section only. Do not combine the two values. Parity is determined in accordance with 6.01.')
para('2.03', 'Where the established reference value is even, the preferred class consists of blue conductors. Where it is odd, the preferred class consists of yellow conductors. If the intact inventory contains one or more conductors in the preferred class, authorize the member of that class bearing the lowest numeric label. The presence of a red conductor does not displace an available preferred-class conductor.')
para('2.04', 'When no intact conductor belongs to the preferred class, review the intact red conductors. If this secondary class is nonempty, authorize its lowest-labeled member. Only if both the preferred class and the red class are empty shall the lowest-labeled member of the entire intact inventory be authorized. White conductors receive no independent priority; they may qualify only through this final fallback.')
para('2.05', 'For an assembly explicitly marked Basic, the special disposition in this paragraph supersedes 2.02 through 2.04. Authorize the lowest-labeled intact red conductor when one exists. If no intact red conductor exists, authorize the highest-labeled intact conductor. This archival provision is retained to distinguish the Basic designation from the Serial fallback; current Final Protocol conductor assemblies use Serial or Linked markings.')
para('2.06', 'The cut control commits the instruction immediately. A correct cut secures the assembly and releases its output. An incorrect cut adds one strike and leaves that conductor cut; reassess the remaining intact inventory before attempting recovery. Following a retune under 1.04, old color reports are withdrawn. The panel identifier and conductor labels remain valid, but the new observed colors govern selection.')
note('Communications record: transmit the intended numeric label before cutting. An output received from another panel is evidence for the reference calculation; it is not itself a wire label.')
c.showPage()

base(4,'Symbolic relays');label('SECTION III  /  GLYPH CONSOLE')
title('Symbolic relay sequence','Applicability: symbol keys with an accumulating acceptance sequence')
para('3.01', 'The symbol keys on an assembly constitute a subset of the master identification series. Exhibit A in Section VI is the controlling series. First identify every symbol actually present, using the exhibit names when speaking. The spatial arrangement of keys has no ordering authority. Similar-looking forms shall be distinguished before an input is authorized.')
para('3.02', 'For Serial assemblies, derive a reference value from the terminal serial numeral. For Linked assemblies, use the numeric output of the named prerequisite instead. The serial numeral has no further role in a Linked glyph sequence. A Basic assembly uses the ordinary direction without a parity determination. The interpretation of even and odd is specified in 6.01.')
para('3.03', 'If the reference value is even, traverse Exhibit A in its published order. If it is odd, traverse the same exhibit in reverse order. Construct the required sequence by retaining only symbols present on the current assembly. An absent symbol is skipped; it is not an instruction to select a substitute. Every present symbol is entered exactly once. The starting symbol is consequently the first present member encountered in the authorized traversal, which need not be the first symbol printed in the exhibit.')
para('3.04', 'Each symbol press is evaluated immediately. After an accepted press, continue with the next remaining member of the sequence established under 3.03. A panel is secured only when its entire present set has been entered in the correct order. Do not infer completion from an intermediate acceptance indicator. The output released upon completion belongs to this panel and may subsequently authorize a different assembly.')
para('3.05', 'An incorrect symbol press adds one strike and erases the entered sequence for this assembly. Begin again with the first member of the same properly derived sequence; do not resume from the point of failure. Accepted inputs on other panels remain intact. Ordinary panel relocation, by contrast, preserves the entered sequence. Where a location change occurs during an exchange, re-identify the assembly by its persistent identifier before continuing.')
para('3.06', 'A report of a symbol already entered is not an instruction to press it again. The technical reader should distinguish the complete sequence on paper from the portion the operator has already submitted. Repeating a verbal instruction after a delayed acknowledgement risks confusing those records. The operator should acknowledge the symbol name and the observed acceptance before the next instruction is issued.')
note('Incorporated exhibit: Section VI, Exhibit A. The exhibit is an ordered identification series, not a depiction of the physical key positions.')
c.showPage()

base(5,'Sequential registers');label('SECTION IV  /  MEMORY REGISTER')
title('Sequential register handling','Applicability: single display numeral and four rearranging labeled keys')
para('4.01', 'A memory register comprises five successive accepted rounds. For each round, record both the position pressed and the printed label on that key. Positions are counted from one through four, left to right, within the register. A label is the numeral printed on a key; it may occupy a different position in the next round. The record of the immediately previous correct press applies only to this register.')
para('4.02', 'Before interpreting the displayed numeral on a Linked register, add the output of the named prerequisite to that numeral. Reduce the sum to the range one through four by the procedure in 6.02. The resulting value is the effective display for 4.03 through 4.05. On a Basic register, the displayed numeral is already effective. The device serial numeral has no part in this calculation.')
para('4.03', 'When the effective display equals one, authorize position one, without regard to the label occupying it. When the effective display equals four, authorize the key bearing the printed label four, without regard to the position it occupies. These two dispositions refer to different types of evidence; neither is a permission to select whichever key appears to match the unadjusted display.')
para('4.04', 'When the effective display equals two, examine the immediately previous correct press on this register. If such a press exists, authorize the key carrying the same printed label as that previous press. Locate that label in the current arrangement; its position may have changed. If there is no previous correct press because this is the first round, authorize position two instead.')
para('4.05', 'When the effective display equals three, authorize the same position used for the immediately previous correct press on this register. The label now occupying that position is immaterial to selection, but must be recorded for the next round. If this is the first round, and no previous correct press exists, authorize position three instead.')
para('4.06', 'After each accepted press, replace the previous-round record with the position and label just used. Recompute the effective display for the new round from its newly shown numeral. Do not carry forward the earlier effective display. On the fifth accepted round the register is secured and releases an output. A mistaken press adds one strike, returns this register to round one and clears its entire correct-press history; discard the corresponding working record. Other panels retain their progress.')
note('Record discipline: a relocation preserves the current round and history; a penalized press resets them. Establish which event occurred before deciding whether the first-round exceptions apply.')
c.showPage()

base(6,'Weighted banks');label('SECTION V  /  LOGIC SWITCHES')
title('Weighted bank verification','Applicability: target display, four weighted toggles and Verify control')
para('5.01', 'The four switches have weights one, two, four and eight. Their physical order may vary. Each weight is attached to its own switch; its screen position is not the weight. The intended logical combination is the set of weights whose sum equals the effective target determined below. Each weight can be included at most once. A logical target of zero requires the empty combination.')
para('5.02', 'For a Linked bank, add the prerequisite panel output to the displayed target and perform the sixteen-value reduction in 6.03. That result is the effective target. For a Serial or Basic bank, use the displayed target directly. Select the weight combination for the effective target before applying any physical inversion. Do not reduce the target using the four-value procedure reserved for memory registers.')
para('5.03', 'The logical combination determined under 5.02 is subject to a separate serial check. On either a Serial or Linked bank, read the terminal numeral of the device serial. If it is even, set the selected weights on and all others off. If it is odd, reverse every one of those four states: every selected weight is set off, and every unselected weight is set on. The requirement concerns all four switches, not only switches that were originally selected.')
para('5.04', 'The prerequisite output affects the target of a Linked bank, but it does not replace the device serial for the inversion check in 5.03. Thus two pieces of evidence may be required: a released panel output and the terminal serial numeral. Keep them separately recorded. A Basic bank is exempt from inversion and submits its logical combination directly.')
para('5.05', 'When an effective target of zero is encountered, the logical combination is empty under 5.01, but the inversion provision remains in force. An odd terminal serial numeral on a Serial or Linked bank therefore produces four physically on switches. Conversely, an effective target of fifteen selects all weights logically, and under the same odd-serial condition produces four physically off switches. These boundary dispositions do not create an exception to the general procedure.')
para('5.06', 'Moving a toggle does not submit an answer. The operator may arrange and review all four states before pressing Verify, which commits the bank as a single answer. A correct verification secures the panel and releases its output. An incorrect verification adds one strike. Recheck the target adjustment, the serial inversion and the correspondence between weights and physical switches before another verification.')
note('Instruction format: communicate each weight together with its final on/off state. A statement of the logical sum alone omits the physical inversion required on odd-serial assemblies.')
c.showPage()

base(7,'Definitions and exhibit');label('SECTION VI  /  INCORPORATED REFERENCE MATERIAL')
title('Definitions & identification','Attachment to Sections I-V / retained with the operational copy')
para('6.01', 'Parity. A value ending in zero, two, four, six or eight is even. A value ending in one, three, five, seven or nine is odd. The terminal serial numeral is the final digit of the complete device serial, not the last digit of a panel identifier. A released output is the number displayed after the named prerequisite is secured. Unsatisfied dependencies do not supply a provisional zero.')
para('6.02', 'Four-value reduction. After adding a prerequisite output to a memory display, repeatedly subtract four while the sum is greater than four. Stop with a value from one through four inclusive. In particular, a multiple of four resolves to four, never zero. For illustration, a sum of ten resolves to two. This operation is incorporated only where expressly required by Section IV.')
para('6.03', 'Sixteen-value reduction. After adding a prerequisite output to a switch target, subtract sixteen if the sum is sixteen or greater. The resulting target lies from zero through fifteen inclusive. For illustration, a sum of nineteen resolves to three; a sum of sixteen resolves to zero. Unlike 6.02, zero is a valid result. Current output and target ranges require at most one subtraction.')
y-=2
label('EXHIBIT A  /  MASTER SYMBOL IDENTIFICATION SERIES')
# The sequence is laid out in one unbroken row to avoid ambiguous row reading order.
names=['Ring','Triangle','Wave','Diamond','Star','Cross','Square','Moon']
glyphs=['◎','△','≈','◇','✦','✚','□','☾']
step=(W-98)/8
c.setStrokeColor(HexColor('#b5b5aa'));c.line(49,y+12,W-49,y+12)
for i,(name,glyph) in enumerate(zip(names,glyphs)):
    x=49+step*(i+.5)
    c.setFillColor(INK);c.setFont('Courier',8);c.drawCentredString(x,y-3,f'{i+1:02d}')
    c.setFont('Glyphs',24);c.drawCentredString(x,y-38,glyph)
    c.setFont('Helvetica',8);c.drawCentredString(x,y-57,name)
c.line(49,y-73,W-49,y-73);y-=98
para('6.04', 'Exhibit A is read from designation 01 toward 08 in the ordinary direction, and from 08 toward 01 in the reverse direction. Section III determines which direction applies and requires absent symbols to be omitted. Identification names remain fixed regardless of direction or key location.')
para('6.05', 'Evidence retention. A concise working record should distinguish the device serial, each secured panel identifier and its output, and the previous position/label pair for the memory register currently in progress. Withdraw superseded wire-color reports after retuning. Solved outputs remain valid when the case layout changes.')
note('END OF CONTROLLED TEXT  /  DP-10.1\n<br/>This original fictional training manual governs the Common Room game only. It is not issued by, affiliated with or applicable to any real investigative agency or real device.')
c.showPage();c.save()
public = ROOT/'public/manuals/defusal-field-manual.pdf'
public.parent.mkdir(parents=True,exist_ok=True)
shutil.copyfile(OUT,public)
print(OUT)
