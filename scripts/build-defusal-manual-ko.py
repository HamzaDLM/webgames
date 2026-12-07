"""Build the Korean companion to DP-10.1, with embedded Korean fonts.
Run with Python, reportlab, fontTools and Noto Serif CJK installed.
This authoring script is not part of the Nuxt application runtime.
"""
from pathlib import Path
from math import cos, sin, pi
import shutil
from fontTools.ttLib import TTFont as SourceFont
from fontTools import subset
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.cu2quPen import Cu2QuPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from reportlab.pdfgen import canvas
from reportlab.lib.colors import HexColor
from reportlab.lib.styles import ParagraphStyle
from reportlab.platypus import Paragraph
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont

ROOT=Path(__file__).resolve().parents[1]
TMP=ROOT/'tmp/pdfs'; TMP.mkdir(parents=True,exist_ok=True)
OUT=ROOT/'output/pdf/defusal-field-manual-ko.pdf'; OUT.parent.mkdir(parents=True,exist_ok=True)

def korean_font(weight):
    # ReportLab requires TrueType outlines. Subset the locally installed CFF
    # collection and convert its curves, keeping searchable text and embedding.
    src=SourceFont(f'/usr/share/fonts/opentype/noto/NotoSerifCJK-{weight}.ttc',fontNumber=1)
    chars=Path(__file__).read_text()+''.join(chr(i) for i in range(32,127))
    sub=subset.Subsetter();sub.populate(text=chars);sub.subset(src)
    order=src.getGlyphOrder(); glyphset=src.getGlyphSet(); glyphs={}
    for name in order:
        pen=TTGlyphPen(glyphset)
        glyphset[name].draw(Cu2QuPen(pen,max_err=1.0,reverse_direction=True))
        glyphs[name]=pen.glyph()
    fb=FontBuilder(src['head'].unitsPerEm,isTTF=True)
    fb.setupGlyphOrder(order);fb.setupCharacterMap(src.getBestCmap());fb.setupGlyf(glyphs)
    fb.setupHorizontalMetrics(dict(src['hmtx'].metrics))
    fb.setupHorizontalHeader(ascent=src['hhea'].ascent,descent=src['hhea'].descent)
    fb.setupNameTable({'familyName':'DP Korean Serif','styleName':weight,'uniqueFontIdentifier':f'DP-KO-{weight}','fullName':f'DP Korean Serif {weight}','psName':f'DPKoreanSerif-{weight}'})
    fb.setupOS2(sTypoAscender=src['OS/2'].sTypoAscender,sTypoDescender=src['OS/2'].sTypoDescender,usWinAscent=src['OS/2'].usWinAscent,usWinDescent=src['OS/2'].usWinDescent)
    fb.setupPost();fb.setupMaxp()
    out=TMP/f'korean-{weight}.ttf';fb.save(out)
    name='KO' if weight=='Regular' else 'KO-Bold'
    pdfmetrics.registerFont(TTFont(name,str(out)))

korean_font('Regular');korean_font('Bold')
pdfmetrics.registerFontFamily('KO',normal='KO',bold='KO-Bold',italic='KO',boldItalic='KO-Bold')
pdfmetrics.registerFont(TTFont('Glyphs','/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'))
W,H=595.28,841.89
INK,RED,PAPER=HexColor('#202a35'),HexColor('#8b302b'),HexColor('#f6f2e8')
c=canvas.Canvas(str(OUT),pagesize=(W,H),pageCompression=1,invariant=1)
c.setTitle('Defusal Protocol | 현장 기술 지침서 DP-10.1 한국어판')
c.setAuthor('Common Room - 가상의 기술수사국')
c.setSubject('폭탄 해체 프로토콜 게임 규칙 / 가상의 훈련 문서 / Korean edition')
body=ParagraphStyle('body',fontName='KO',fontSize=10.6,leading=18,textColor=INK,wordWrap='CJK')
small=ParagraphStyle('small',parent=body,fontSize=9.4,leading=16)
y=0

def base(page,section):
    global y
    c.setFillColor(PAPER);c.rect(0,0,W,H,fill=1,stroke=0)
    c.setStrokeColor(HexColor('#dcd6c7'));c.setLineWidth(.5)
    c.line(45,786,W-45,786);c.line(45,56,W-45,56)
    c.setFillColor(INK);c.setFont('KO-Bold',8);c.drawString(45,802,'기술수사국  /  BUREAU OF TECHNICAL INVESTIGATION')
    c.setFont('KO',8);c.drawRightString(W-45,802,'DP-10.1-KO / 관리본')
    c.setFont('KO',7.4);c.drawString(45,41,'COMMON ROOM / 가상의 훈련 문서')
    c.drawRightString(W-45,41,f'{section}   |   {page:02d} / 07');y=752

def label(text):
    global y
    c.setFillColor(RED);c.setFont('KO-Bold',9);c.drawString(49,y,text);y-=32

def title(text,sub):
    global y
    c.setFillColor(INK);c.setFont('KO-Bold',24);c.drawString(49,y,text);y-=25
    c.setFont('KO',9);c.drawString(49,y,sub);y-=34

def para(n,text,style=body):
    global y
    p=Paragraph(f'<b>{n}</b>  {text}' if n else text,style)
    _,h=p.wrap(W-98,700)
    if y-h<80:raise RuntimeError(f'Page overflow at {n}: {y-h}')
    p.drawOn(c,49,y-h);y-=h+14

def note(text):
    global y
    c.setStrokeColor(RED);c.setLineWidth(1);c.line(49,y,W-49,y);y-=19
    para('',text,small)

def seal(x,y,r):
    c.saveState();c.setStrokeColor(INK);c.setFillColor(INK)
    for rr in (r,r-5,r-20):c.setLineWidth(1 if rr==r else .5);c.circle(x,y,rr,stroke=1,fill=0)
    for i in range(16):
        a=i*pi/8;c.circle(x+(r-12)*cos(a),y+(r-12)*sin(a),1.2,fill=1,stroke=0)
    p=c.beginPath();p.moveTo(x-25,y+21);p.lineTo(x+25,y+21);p.lineTo(x+21,y-14);p.lineTo(x,y-31);p.lineTo(x-21,y-14);p.close();c.drawPath(p,stroke=1,fill=0)
    c.setFont('Times-Bold',19);c.drawCentredString(x,y-1,'BTI')
    c.setFont('KO',5);c.drawCentredString(x,y-12,'기 술 수 사 국');c.restoreState()

base(1,'배포 공문');seal(W/2,672,67);y=567
label('현장작전실 / 특수장치과');y-=9
c.setFillColor(INK);c.setFont('KO-Bold',36);c.drawString(49,y,'폭탄 해체');y-=48;c.drawString(49,y,'프로토콜');y-=29
c.setFont('KO',12);c.drawString(49,y,'현장 기술 지침서 / DEFUSAL PROTOCOL');y-=35
c.setStrokeColor(INK);c.line(49,y,W-49,y);y-=26
for key,value in [('문서번호','DP-10 / FINAL PROTOCOL'),('발행구분','개정 10.1 / 한국어 작전용 관리본'),('배포대상','지정 기술 담당자 및 현장 조작자')]:
    c.setFont('KO-Bold',8.5);c.drawString(49,y,key);c.setFont('KO',8.5);c.drawString(146,y,value);y-=22
y-=12
para('시행 공문', '본 지침서는 Final Protocol 훈련 장치의 식별, 통신 및 조작 절차를 정한다. 지정 기술 담당자는 훈련 전 과정에서 본 문서를 보관하며, 현장에서 보고된 관측 사항을 해당 조항과 대조한 후에만 조작 지시를 전달하여야 한다.')
para('', '본 사건 기록은 행정상 주제별로 편철되어 있다. 기술 절차에는 다른 절에 수록된 정의 또는 도판이 적용될 수 있다. 기억에 의존한 판단, 패널의 위치 또는 조건의 일부만 읽은 결과를 완전한 절차의 대용으로 삼아서는 아니 된다.')
c.saveState();c.translate(438,132);c.rotate(-7);c.setStrokeColor(RED);c.setFillColor(RED);c.setLineWidth(1.6);c.rect(-89,-19,178,38);c.setFont('KO-Bold',15);c.drawCentredString(0,-5,'배포 통제 / 관리본');c.restoreState()
c.setFillColor(INK);c.setFont('KO',8);c.drawString(49,109,'훈련 장치: 패널 8개');c.drawString(49,95,'가상의 기관 / 게임 전용 문서');c.showPage()

base(2,'일반 지침');label('제I절 / 행정 및 현장 수행');title('권한 및 적용 범위','수신: 작전요원 / 기술 담당자 / 현장 감독자')
para('1.01', 'Final Protocol은 2인 훈련이다. 현장 조작자는 장치를 관찰하고 조작하며, 기술 담당자는 본 지침서를 열람한다. 1인 시험에서는 한 사람이 두 역할을 겸할 수 있다. 문서를 열어도 장치의 시간은 정지하지 않는다. 제한 시간은 12분이며 대상 패널은 8개이다. 모든 패널을 해결하여야 완료된다. 세 번째 오류(Strike)가 기록되거나 시간이 만료되면 훈련은 종료된다.')
para('1.02', '지시를 내리기 전에 조작자는 패널 식별번호, 패널에 표시된 규칙 구분 및 현재 관측 사항을 보고하여야 한다. A3와 같은 식별번호는 고정된 참조이며, 케이스 안의 위치는 식별번호가 아니다. 패널을 해결하면 숫자 출력값이 공개된다. Linked 패널은 지정된 선행 패널이 해결되기 전까지 조작할 수 없다. 출력값은 선행 패널의 식별번호와 함께 기록하고, 그 패널이 있던 자리에 새로 배치된 패널과 혼동하지 않는다.')
para('1.03', 'Serial(일련번호) 규칙은 장치 일련번호의 맨 끝 숫자를 사용한다. Linked(연동) 규칙은 해당 기술 절차가 정한 곳에 선행 패널의 출력값을 사용한다. 두 값은 별도의 기록 사항이다. 명시된 지시가 없는 한 배터리 수나 패널 식별번호를 계산값으로 사용하지 않는다. 홀짝 및 두 가지 수치 환산 절차는 제VI절, 7쪽에 수록한다.')
para('1.04', '패널 이동 및 전선 색상 재조정은 화면에 별도의 통지 없이 발생할 수 있다. 실제 변경은 조작자의 제출 동작이 판정된 뒤 적용된다. 변경은 최대 4회이다. 제출한 패널의 판정이 변경보다 먼저 이루어진다. 패널 식별번호, 해결된 출력값 및 승인된 순서 진행 상태는 이동 후에도 유지된다. 방금 조작한 패널 이외의, 아직 절단하지 않은 미해결 전선 패널은 색상이 바뀔 수 있다. 절단을 지시하기 전에 기록된 색상이 현재 패널의 색상과 일치하는지 확인하여야 한다.')
para('1.05', '조작자는 응답이 승인되었는지, 패널이 해결되었는지, 오류로 판정되었는지를 구분하여 보고한다. 기호 또는 기억 절차의 중간 입력이 승인되었다고 해서 패널 전체가 해결된 것은 아니다. 오래된 관측 정보로 인해 제출이 거부되면 다시 읽어야 하며, 이 거부 자체는 오류 횟수를 늘리지 않는다. 실제로 판정된 오답은 오류를 추가한다. 패널을 열거나 관측 사항을 읽는 행위는 정답 제출이 아니다.')
para('1.06', '기술 문서 편철 순서는 다음과 같다. 도선 조립체는 제II절(3쪽), 기호 계전기는 제III절(4쪽), 순차 레지스터는 제IV절(5쪽), 가중치 스위치 뱅크는 제V절(6쪽), 정의 및 식별 도판은 제VI절(7쪽)에 둔다. 이 목록은 주제의 위치를 안내하며 정답을 제공하지 않는다. 해당 절과 그 절이 인용한 모든 조항을 함께 적용한다.')
c.showPage()

base(3,'도선 조립체');label('제II절 / SIGNAL WIRES');title('도선 처리 절차','적용 대상: 숫자 표기와 개별 절단 장치가 있는 유색 전선')
para('2.01', '도선은 옆에 인쇄된 숫자 표기로 식별한다. 맨 위의 도선이 가장 작은 번호의 도선인 것은 아니며, 위치가 바뀌어도 번호는 바뀌지 않는다. 본 절을 적용하기 전에 현재 절단되지 않은 도선의 목록을 확인한다. 이미 절단한 도선은 아래의 모든 후보군과 대체 후보군에서 제외한다.')
para('2.02', 'Serial 패널의 기준값은 1.03에 따른 장치 일련번호의 맨 끝 숫자로 정한다. Linked 패널은 해당 패널에 명시된 선행 패널의 출력값을 받아, 본 절에서만 그 값을 일련번호 숫자 대신 사용한다. 두 값을 더하거나 결합하지 않는다. 기준값의 홀짝은 6.01에 따라 판정한다.')
para('2.03', '기준값이 짝수이면 파란색 도선을 우선 후보군으로 정한다. 홀수이면 노란색 도선이 우선 후보군이다. 절단되지 않은 도선 중 우선 후보군에 해당하는 도선이 하나 이상 있으면, 그 후보군에서 숫자 표기가 가장 작은 도선을 절단하도록 지시한다. 우선 후보가 존재하는 경우 빨간색 도선이 있더라도 우선 후보를 대신하지 못한다.')
para('2.04', '우선 후보군에 해당하는 미절단 도선이 하나도 없을 때에는 미절단 빨간색 도선을 검토한다. 빨간색 도선이 있으면 그중 번호가 가장 작은 도선을 지시한다. 우선 후보와 빨간색 후보가 모두 없을 때에만, 전체 미절단 도선 중 번호가 가장 작은 것을 지시한다. 흰색 도선에는 독립적인 우선권이 없으며, 마지막 대체 절차를 통해서만 선택될 수 있다.')
para('2.05', 'Basic(기본)으로 명시된 조립체에는 2.02부터 2.04 대신 본 항의 특별 절차를 적용한다. 미절단 빨간색 도선이 있으면 그중 가장 작은 번호를 선택한다. 빨간색 도선이 없으면 전체 미절단 도선 중 가장 큰 번호를 선택한다. 이 보존 조항은 Basic 규칙과 Serial의 대체 절차를 구별하기 위한 것이다. 현행 Final Protocol의 전선 패널에는 Serial 또는 Linked가 표시된다.')
para('2.06', '절단 장치를 누르는 즉시 지시가 제출된다. 올바른 절단은 패널을 해결하고 출력값을 공개한다. 잘못된 절단은 오류를 1회 추가하며, 해당 도선은 절단된 채 남는다. 재시도하기 전에 남은 미절단 목록을 다시 평가한다. 1.04의 색상 재조정이 발생하면 이전 색상 보고는 폐기한다. 패널 식별번호와 도선 번호는 유지되지만, 선택에는 새로 관측한 색상을 적용한다.')
note('통신 기록: 절단 전에 대상 도선의 숫자 표기를 복창한다. 다른 패널에서 받은 출력값은 기준값 계산에 쓰이는 자료이며, 그 자체가 절단할 도선 번호를 뜻하지 않는다.')
c.showPage()

base(4,'기호 계전기');label('제III절 / GLYPH CONSOLE');title('기호 계전기 입력 순서','적용 대상: 승인된 기호가 순차적으로 누적되는 기호 키패드')
para('3.01', '패널의 기호 키는 기준 식별 계열의 일부로 구성된다. 제VI절의 도판 A가 공식 순서이다. 먼저 도판의 명칭을 사용하여 실제 패널에 있는 기호를 모두 식별한다. 키의 물리적 배치는 입력 순서를 정하지 않는다. 모양이 비슷한 기호는 입력을 지시하기 전에 구별하여야 한다.')
para('3.02', 'Serial 패널은 일련번호의 맨 끝 숫자를 기준값으로 삼는다. Linked 패널은 지정된 선행 패널의 숫자 출력값을 대신 사용한다. Linked 기호 순서에서는 일련번호 숫자를 추가로 사용하지 않는다. Basic 패널은 홀짝 판정 없이 정방향을 사용한다. 짝수와 홀수의 해석은 6.01에 따른다.')
para('3.03', '기준값이 짝수이면 도판 A를 수록된 순서대로 읽는다. 홀수이면 동일한 도판을 역순으로 읽는다. 이 순서에서 현재 패널에 존재하는 기호만 남겨 입력 순서를 만든다. 없는 기호는 건너뛰며, 다른 기호로 대체하지 않는다. 존재하는 각 기호는 정확히 한 번씩 입력한다. 따라서 첫 입력은 지정된 방향으로 읽을 때 처음 만나는 현재 패널의 기호이며, 도판의 첫 기호와 반드시 같지는 않다.')
para('3.04', '기호를 누를 때마다 즉시 판정된다. 입력이 승인되면 3.03에서 정한 순서의 다음 미입력 기호로 진행한다. 현재 패널의 모든 기호를 올바른 순서로 입력해야 패널이 해결된다. 중간 승인 표시를 전체 완료로 해석하지 않는다. 완료 시 공개되는 출력값은 이 패널의 값이며, 이후 다른 조립체의 조작을 허용할 수 있다.')
para('3.05', '잘못된 기호를 누르면 오류가 1회 추가되고 해당 패널의 입력 순서가 전부 초기화된다. 올바르게 산출한 동일한 순서의 첫 기호부터 다시 시작하며, 실패 지점에서 이어서 진행하지 않는다. 다른 패널의 승인된 입력은 유지된다. 반면 단순한 패널 이동은 입력 순서를 보존한다. 통신 중 위치가 바뀌면 계속하기 전에 고정 식별번호로 해당 패널을 다시 확인한다.')
para('3.06', '이미 입력한 기호를 보고하는 것은 그 기호를 다시 누르라는 지시가 아니다. 기술 담당자는 종이에 기록한 전체 입력 순서와 조작자가 이미 제출한 구간을 구별하여 관리한다. 응답이 늦다는 이유로 구두 지시를 반복하면 두 기록이 혼동될 수 있다. 조작자는 다음 지시를 받기 전에 기호 명칭과 화면에서 확인한 승인 결과를 함께 보고한다.')
note('인용 도판: 제VI절의 도판 A. 도판은 순서가 있는 식별 계열이며, 실제 키의 물리적 배치를 나타내지 않는다.')
c.showPage()

base(5,'순차 레지스터');label('제IV절 / MEMORY REGISTER');title('순차 레지스터 취급','적용 대상: 숫자 표시창 1개와 배열이 바뀌는 숫자 키 4개')
para('4.01', '기억 레지스터는 연속된 5회의 승인된 라운드로 구성된다. 각 라운드마다 누른 위치와 그 키에 인쇄된 숫자를 모두 기록한다. 위치는 레지스터 안에서 왼쪽부터 1, 2, 3, 4로 센다. 키 표기값은 키에 인쇄된 숫자이며, 다음 라운드에는 다른 위치에 있을 수 있다. 직전 정답 입력의 기록은 해당 레지스터에만 적용한다.')
para('4.02', 'Linked 레지스터의 표시 숫자를 해석하기 전에 지정된 선행 패널의 출력값을 그 숫자에 더한다. 6.02의 절차로 합계를 1부터 4 사이의 값으로 환산한다. 그 결과를 4.03부터 4.05에서 사용할 유효 표시값으로 삼는다. Basic 레지스터는 표시 숫자를 그대로 유효 표시값으로 사용한다. 장치 일련번호의 숫자는 이 계산에 관여하지 않는다.')
para('4.03', '유효 표시값이 1이면 그 키의 표기값과 관계없이 위치 1을 지시한다. 유효 표시값이 4이면 그 키의 위치와 관계없이 숫자 4가 인쇄된 키를 지시한다. 두 처분은 서로 다른 종류의 관측 정보를 참조한다. 어느 경우에도 환산 전 표시 숫자와 겉보기에 일치하는 키를 임의로 선택해서는 아니 된다.')
para('4.04', '유효 표시값이 2이면 이 레지스터의 직전 정답 입력을 확인한다. 기록이 있으면 직전 정답 키에 인쇄되어 있던 숫자와 같은 숫자의 키를 지시한다. 현재 배열에서 해당 숫자를 다시 찾아야 하며, 위치는 바뀌었을 수 있다. 첫 라운드이므로 직전 정답 입력이 없다면 대신 위치 2를 지시한다.')
para('4.05', '유효 표시값이 3이면 이 레지스터의 직전 정답 입력과 같은 위치를 지시한다. 현재 그 위치에 인쇄된 숫자는 선택 기준이 아니지만, 다음 라운드를 위해 기록하여야 한다. 첫 라운드이며 직전 정답 입력이 없다면 대신 위치 3을 지시한다.')
para('4.06', '입력이 승인될 때마다 직전 라운드 기록을 방금 누른 위치와 표기값으로 교체한다. 새 라운드에는 새로 표시된 숫자로 유효 표시값을 다시 계산한다. 이전 유효 표시값을 그대로 사용하지 않는다. 다섯 번째 입력이 승인되면 레지스터가 해결되고 출력값이 공개된다. 오답은 오류를 1회 추가하고, 해당 레지스터를 첫 라운드로 되돌리며 정답 입력 이력을 전부 지운다. 관련 작업 기록을 폐기하여야 한다. 다른 패널의 진행 상태는 유지된다.')
note('기록 관리: 패널 이동은 현재 라운드와 이력을 보존하지만, 오답 판정은 이를 초기화한다. 첫 라운드 예외를 적용하기 전에 어느 사건이 발생했는지 확인한다.')
c.showPage()

base(6,'가중치 스위치 뱅크');label('제V절 / LOGIC SWITCHES');title('가중치 뱅크 검증','적용 대상: 목표값 표시창, 가중치 토글 4개 및 Verify 버튼')
para('5.01', '네 스위치의 가중치는 1, 2, 4, 8이다. 물리적 순서는 바뀔 수 있다. 각 가중치는 해당 스위치에 붙어 있으며, 화면상의 위치가 가중치를 뜻하지 않는다. 논리적 조합은 아래 절차로 정한 유효 목표값과 합계가 같은 가중치 집합이다. 각 가중치는 최대 한 번만 포함한다. 논리적 목표값이 0이면 아무 가중치도 선택하지 않는다.')
para('5.02', 'Linked 뱅크에서는 표시된 목표값에 선행 패널의 출력값을 더하고, 6.03의 16값 환산을 수행한다. 결과를 유효 목표값으로 삼는다. Serial 또는 Basic 뱅크는 표시된 목표값을 그대로 사용한다. 물리적 상태를 반전하기 전에 유효 목표값에 맞는 가중치 조합을 먼저 정한다. 기억 레지스터 전용인 4값 환산을 목표값에 적용하지 않는다.')
para('5.03', '5.02에서 정한 논리적 조합에는 별도의 일련번호 검사가 적용된다. Serial과 Linked 뱅크 모두 장치 일련번호의 맨 끝 숫자를 읽는다. 짝수이면 선택한 가중치를 켜고 나머지를 끈다. 홀수이면 네 상태를 모두 반대로 바꾼다. 즉 선택한 가중치는 모두 끄고, 선택하지 않은 가중치는 모두 켠다. 이 요구는 처음 선택한 스위치만이 아니라 네 스위치 전체에 적용된다.')
para('5.04', '선행 패널의 출력값은 Linked 뱅크의 목표값에 영향을 주지만, 5.03의 반전 검사에서 장치 일련번호를 대체하지 않는다. 따라서 선행 패널의 출력값과 일련번호의 맨 끝 숫자라는 두 자료가 필요할 수 있다. 두 값을 별도로 기록한다. Basic 뱅크에는 반전을 적용하지 않으며 논리적 조합을 그대로 제출한다.')
para('5.05', '유효 목표값이 0이면 5.01에 따라 논리적 조합은 비어 있지만, 반전 규정은 여전히 적용된다. 따라서 일련번호 끝 숫자가 홀수인 Serial 또는 Linked 뱅크에서는 네 스위치를 실제로 모두 켜야 한다. 반대로 유효 목표값이 15이면 논리적으로 모든 가중치가 선택되므로, 같은 홀수 조건에서는 네 스위치를 실제로 모두 끈다. 이 경계값 처리는 일반 절차의 예외가 아니다.')
para('5.06', '토글을 움직이는 행위는 답안을 제출하지 않는다. 조작자는 네 상태를 모두 배치하고 확인한 뒤 Verify(검증)를 누를 수 있으며, 이 버튼은 뱅크 전체를 하나의 답안으로 제출한다. 올바른 검증은 패널을 해결하고 출력값을 공개한다. 잘못된 검증은 오류를 1회 추가한다. 재검증 전에 목표값 보정, 일련번호에 따른 반전 및 가중치와 실제 스위치의 대응을 다시 확인한다.')
note('지시 형식: 각 가중치와 그 스위치의 최종 켜짐/꺼짐 상태를 함께 전달한다. 논리적 합계만 말하면 홀수 일련번호에서 필요한 물리적 반전 지시가 빠진다.')
c.showPage()

base(7,'정의 및 도판');label('제VI절 / 인용 참조 자료');title('정의 및 식별 자료','제I절부터 제V절까지의 부속 자료 / 작전용 관리본에 첨부')
para('6.01', '홀짝. 끝 숫자가 0, 2, 4, 6, 8인 값은 짝수이며, 1, 3, 5, 7, 9인 값은 홀수이다. 일련번호의 맨 끝 숫자란 장치 전체 일련번호의 마지막 숫자이며, 패널 식별번호의 마지막 숫자가 아니다. 출력값은 지정된 선행 패널을 해결한 뒤 표시되는 숫자이다. 선행 조건을 충족하지 못했다고 해서 임시로 0을 사용해서는 아니 된다.')
para('6.02', '4값 환산. 기억 표시값에 선행 출력값을 더한 뒤, 합계가 4보다 큰 동안 4를 반복해서 뺀다. 1부터 4 사이의 값이 되면 멈춘다. 특히 4의 배수는 0이 아니라 4가 된다. 예를 들어 합계 10은 2로 환산된다. 이 연산은 제IV절에서 명시적으로 요구한 곳에만 적용한다.')
para('6.03', '16값 환산. 스위치 목표값에 선행 출력값을 더한 뒤, 합계가 16 이상이면 16을 뺀다. 결과 목표값은 0부터 15 사이이다. 예를 들어 합계 19는 3이 되고, 합계 16은 0이 된다. 6.02와 달리 0도 유효한 결과이다. 현재 출력값 및 목표값의 범위에서는 최대 한 번만 빼면 된다.')
y-=2;label('도판 A / 기준 기호 식별 계열')
names=['고리','삼각형','물결','마름모','별','십자','사각형','달']
english=['Ring','Triangle','Wave','Diamond','Star','Cross','Square','Moon']
glyphs=['◎','△','≈','◇','✦','✚','□','☾'];step=(W-98)/8
c.setStrokeColor(HexColor('#b5b5aa'));c.line(49,y+12,W-49,y+12)
for i,(name,en,glyph) in enumerate(zip(names,english,glyphs)):
    x=49+step*(i+.5);c.setFillColor(INK);c.setFont('KO',8);c.drawCentredString(x,y-3,f'{i+1:02d}')
    c.setFont('Glyphs',24);c.drawCentredString(x,y-38,glyph)
    c.setFont('KO',8);c.drawCentredString(x,y-57,name)
    c.setFont('Helvetica',7);c.drawCentredString(x,y-70,en)
c.line(49,y-84,W-49,y-84);y-=108
para('6.04', '도판 A의 정방향은 번호 01에서 08로 진행하며, 역방향은 08에서 01로 진행한다. 적용할 방향은 제III절에 따라 정하고, 현재 패널에 없는 기호는 제외한다. 식별 명칭은 읽는 방향이나 키의 위치와 관계없이 고정된다.')
para('6.05', '관측 기록 보존. 간결한 작업 기록에는 장치 일련번호, 해결된 각 패널의 식별번호와 출력값, 현재 진행 중인 기억 레지스터의 직전 위치/표기값 쌍을 구분하여 남긴다. 전선 재조정 뒤에는 이전 색상 보고를 폐기한다. 해결된 출력값은 케이스 배치가 바뀌어도 유효하다.')
note('관리 본문 끝 / DP-10.1-KO<br/>본 문서는 Common Room 게임만을 위한 창작 훈련 지침서이다. 실제 수사기관이 발행하거나 관여한 문서가 아니며, 실제 장치에 적용되지 않는다.')
c.showPage();c.save()
public=ROOT/'public/manuals/defusal-field-manual-ko.pdf';public.parent.mkdir(parents=True,exist_ok=True);shutil.copyfile(OUT,public)
print(OUT)
