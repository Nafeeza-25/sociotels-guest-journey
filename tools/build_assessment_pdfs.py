"""Rebuild the assessment PDFs from the current prototype and source notes."""
from pathlib import Path
from io import BytesIO
import os
import re
from PIL import Image
from reportlab.lib import colors
from reportlab.lib.enums import TA_LEFT, TA_CENTER
from reportlab.lib.pagesizes import A4, landscape
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import mm
from reportlab.lib.utils import ImageReader
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import (SimpleDocTemplate, Paragraph, Spacer, Table,
                                TableStyle, PageBreak, KeepTogether, Image as FlowImage)
from reportlab.pdfgen import canvas

ROOT = Path(__file__).resolve().parents[1]
DOCS = ROOT / 'docs'
GREEN = colors.HexColor('#1E5B4B')
INK = colors.HexColor('#1B1E24')
MUTED = colors.HexColor('#5F6570')
LINE = colors.HexColor('#E7E4DE')
BG = colors.HexColor('#FAF9F6')
PALE = colors.HexColor('#E7F0ED')
FONT = 'Helvetica'
FONT_B = 'Helvetica-Bold'
DISPLAY = 'Helvetica'
DISPLAY_B = 'Helvetica-Bold'

# Embed portable system fonts when available. Arial carries the rupee glyph;
# Georgia gives the PDFs a serif display face while the website uses Instrument.
FONT_DIR = Path(os.environ.get('WINDIR', r'C:\Windows')) / 'Fonts'
for name, filename in [('Arial', 'arial.ttf'), ('Arial-Bold', 'arialbd.ttf'),
                       ('Georgia', 'georgia.ttf'), ('Georgia-Bold', 'georgiab.ttf')]:
    font_path = FONT_DIR / filename
    if font_path.exists():
        pdfmetrics.registerFont(TTFont(name, str(font_path)))
if 'Arial' in pdfmetrics.getRegisteredFontNames():
    FONT, FONT_B = 'Arial', 'Arial-Bold'
if 'Georgia' in pdfmetrics.getRegisteredFontNames():
    DISPLAY, DISPLAY_B = 'Georgia', 'Georgia-Bold'
pdfmetrics.registerFontFamily('Arial', normal='Arial', bold='Arial-Bold', italic='Arial', boldItalic='Arial-Bold')

styles = getSampleStyleSheet()
styles.add(ParagraphStyle(name='TitleV3', parent=styles['Title'], fontName=DISPLAY_B, fontSize=25, leading=29, textColor=INK, spaceAfter=5))
styles.add(ParagraphStyle(name='SubV3', parent=styles['Normal'], fontName=FONT, fontSize=10, leading=14, textColor=MUTED, spaceAfter=12))
styles.add(ParagraphStyle(name='H1V3', parent=styles['Heading1'], fontName=DISPLAY_B, fontSize=17, leading=21, textColor=GREEN, spaceBefore=12, spaceAfter=7, keepWithNext=True))
styles.add(ParagraphStyle(name='H2V3', parent=styles['Heading2'], fontName=DISPLAY_B, fontSize=12, leading=15, textColor=INK, spaceBefore=9, spaceAfter=4, keepWithNext=True))
styles.add(ParagraphStyle(name='BodyV3', parent=styles['BodyText'], fontName=FONT, fontSize=9.1, leading=13, textColor=INK, spaceAfter=5))
styles.add(ParagraphStyle(name='SmallV3', parent=styles['BodyText'], fontName=FONT, fontSize=7.5, leading=10, textColor=MUTED, spaceAfter=3))
styles.add(ParagraphStyle(name='BulletV3', parent=styles['BodyText'], fontName=FONT, fontSize=8.8, leading=12, leftIndent=12, firstLineIndent=-8, textColor=INK, spaceAfter=3))
styles.add(ParagraphStyle(name='CellV3', parent=styles['BodyText'], fontName=FONT, fontSize=7.8, leading=10.2, textColor=INK))
styles.add(ParagraphStyle(name='CellHeadV3', parent=styles['BodyText'], fontName=FONT_B, fontSize=7.6, leading=9.8, textColor=colors.white))

def esc(s):
    s = s.replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;')
    s = re.sub(r'\*\*(.*?)\*\*', r'<b>\1</b>', s)
    s = re.sub(r'`([^`]+)`', r'<font name="Courier">\1</font>', s)
    s = re.sub(r'\[([^\]]+)\]\((https?://[^)]+)\)', r'<link href="\2" color="#1E5B4B"><u>\1</u></link>', s)
    s = re.sub(r'\[([^\]]+)\]\(([^)]+)\)', r'<u>\1</u>', s)
    return s

def footer(c, doc):
    c.saveState()
    w, h = doc.pagesize
    c.setStrokeColor(LINE); c.line(18*mm, 13*mm, w-18*mm, 13*mm)
    c.setFont(FONT, 7); c.setFillColor(MUTED)
    c.drawString(18*mm, 8*mm, 'SOCIOTELS  /  PRODUCT & TECHNOLOGY FELLOWSHIP  /  PROTOTYPE V3')
    c.drawRightString(w-18*mm, 8*mm, str(doc.page))
    c.restoreState()

def md_pdf(md_path, pdf_path, title, subtitle):
    lines = md_path.read_text(encoding='utf-8').splitlines()
    story = [Paragraph(esc(title), styles['TitleV3']), Paragraph(esc(subtitle), styles['SubV3'])]
    i = 0
    while i < len(lines):
        line = lines[i].strip()
        if not line or line in ('---', '```', '>'):
            i += 1; continue
        if line == '# Task F: Future Scalability':
            story.append(PageBreak())
            story.append(Paragraph(esc(line[2:]), styles['H1V3']))
            i += 1
            continue
        if line.startswith('# '):
            story.append(Paragraph(esc(line[2:]), styles['H1V3']))
        elif line.startswith('## '):
            story.append(Paragraph(esc(line[3:]), styles['H1V3']))
        elif line.startswith('### '):
            story.append(Paragraph(esc(line[4:]), styles['H2V3']))
        elif line.startswith('|'):
            rows=[]
            while i < len(lines) and lines[i].strip().startswith('|'):
                cells=[x.strip() for x in lines[i].strip().strip('|').split('|')]
                if not all(re.fullmatch(r'[-: ]+', x or ' ') for x in cells):
                    rows.append(cells)
                i += 1
            if rows:
                n=max(len(r) for r in rows); width=(A4[0]-40*mm)/n
                data=[]
                for ri,row in enumerate(rows):
                    row=row+['']*(n-len(row))
                    data.append([Paragraph(esc(x), styles['CellHeadV3'] if ri==0 else styles['CellV3']) for x in row])
                t=Table(data, colWidths=[width]*n, repeatRows=1, hAlign='LEFT')
                t.setStyle(TableStyle([('BACKGROUND',(0,0),(-1,0),GREEN),('GRID',(0,0),(-1,-1),.35,LINE),('VALIGN',(0,0),(-1,-1),'TOP'),('LEFTPADDING',(0,0),(-1,-1),5),('RIGHTPADDING',(0,0),(-1,-1),5),('TOPPADDING',(0,0),(-1,-1),4),('BOTTOMPADDING',(0,0),(-1,-1),4),('ROWBACKGROUNDS',(0,1),(-1,-1),[colors.white,BG])]))
                story.extend([Spacer(1,4),t,Spacer(1,7)])
            continue
        elif line.startswith('- '):
            story.append(Paragraph('• '+esc(line[2:]), styles['BulletV3']))
        elif re.match(r'^\d+\.\s',line):
            story.append(Paragraph(esc(line), styles['BulletV3']))
        elif line.startswith('> '):
            q=Table([[Paragraph(esc(line[2:]),styles['BodyV3'])]],colWidths=[A4[0]-45*mm])
            q.setStyle(TableStyle([('BACKGROUND',(0,0),(-1,-1),PALE),('BOX',(0,0),(-1,-1),.4,LINE),('LEFTPADDING',(0,0),(-1,-1),9),('RIGHTPADDING',(0,0),(-1,-1),9),('TOPPADDING',(0,0),(-1,-1),7),('BOTTOMPADDING',(0,0),(-1,-1),3)]))
            story.extend([q,Spacer(1,7)])
        elif line.startswith('```'):
            # Keep schema snippets readable without letting them dominate the page.
            code=[]; i+=1
            while i<len(lines) and not lines[i].strip().startswith('```'):
                code.append(lines[i]); i+=1
            story.append(Paragraph(esc(' '.join(x.strip() for x in code)), styles['SmallV3']))
        else:
            story.append(Paragraph(esc(line), styles['BodyV3']))
        i+=1
    doc=SimpleDocTemplate(str(pdf_path),pagesize=A4,rightMargin=20*mm,leftMargin=20*mm,topMargin=18*mm,bottomMargin=19*mm,title=title,author='Nafeeza Zakir')
    doc.build(story,onFirstPage=footer,onLaterPages=footer)

def paragraph(c, text, x, y, width, size=12, leading=None, color=INK, bold=False):
    if leading is None: leading=size*1.3
    p=Paragraph(text,ParagraphStyle('p',fontName=FONT_B if bold else FONT,fontSize=size,leading=leading,textColor=color))
    w,h=p.wrap(width,600); p.drawOn(c,x,y-h); return h

def journey_pdf(path):
    size=landscape(A4); w,h=size; c=canvas.Canvas(str(path),pagesize=size)
    phases=[
      ('01','Search','Describe a trip, set dates and party size','Unclear destination or trip needs','Search accepts a place or trip description; dates and occupancy are explicit.'),
      ('02','Results','Compare stays for the selected dates','Prices are hard to compare','Show all-in totals, taxes and only verified availability cues.'),
      ('03','Property','Review location, photos, amenities and policies','Stock imagery may be mistaken for real property photos','Label photos as representative and keep property facts in demo-data context.'),
      ('04','Room','Select exact bed or room and assign guests','Occupancy and rate conditions can surprise groups','Validate occupancy, meal plan and flexible or non-refundable rate.'),
      ('05','Guest details','Enter lead guest and optional requests','Long forms and default extras create friction','Validate inline; extras start off; keep total visible.'),
      ('06','Review','Check every charge and cancellation dates','Hidden fees and vague terms undermine trust','Itemise total, show ₹0 booking fee and dated cancellation terms.'),
      ('07','Payment','Choose UPI, card or net banking','Declines create anxiety','Mock gateway states explain failure, preserve hold and allow retry.'),
      ('08','Confirmation','Check booking reference and next steps','Guest may not know what happens next','Show dates, unit, paid amount, policies and follow-up actions.'),
      ('09','Communicate','Message property before or during stay','Questions can get lost across channels','Keep messages on booking; WhatsApp handoff is simulated.'),
      ('10','Extend','Request more nights on same unit','Bed may be occupied or price unclear','Check same unit, show alternatives and re-quote.'),
      ('11','Feedback','Rate the stay and share a review','No timely feedback or return path','Prompt after check-out; link review to stay and property.'),
    ]
    def header(title,sub,page):
        c.setFillColor(BG); c.rect(0,0,w,h,fill=1,stroke=0)
        c.setFillColor(GREEN); c.rect(0,h-7*mm,w,7*mm,fill=1,stroke=0)
        c.setFillColor(INK); c.setFont(FONT_B,23); c.drawString(18*mm,h-25*mm,title)
        c.setFillColor(MUTED); c.setFont(FONT,9); c.drawString(18*mm,h-32*mm,sub)
        c.setStrokeColor(LINE); c.line(18*mm,12*mm,w-18*mm,12*mm)
        c.setFillColor(MUTED); c.setFont(FONT,7); c.drawString(18*mm,7*mm,'SOCIOTELS  /  GUEST JOURNEY  /  DEMO DATA'); c.drawRightString(w-18*mm,7*mm,str(page))
    for page,(title,sub,group) in enumerate([
      ('Booking journey','Stages 1–8 move from discovery to confirmed booking. Research friction points are hypotheses.',phases[:8]),
      ('After the booking','Communication, extension and feedback continue the relationship after confirmation.',phases[8:])],1):
        header(title,sub,page)
        cols=4 if page==1 else 3; gap=5*mm; margin=18*mm
        cw=(w-2*margin-gap*(cols-1))/cols
        ch=71*mm if page==1 else 108*mm
        top=h-43*mm
        # The first eight steps flow left-to-right, then snake back across the
        # second row so the cards read as one connected journey.
        visual_group = group[:4] + list(reversed(group[4:])) if page == 1 else group
        for idx,item in enumerate(visual_group):
            row=idx//cols; col=idx%cols
            x=margin+col*(cw+gap); y=top-(row+1)*ch-row*5*mm
            c.setFillColor(colors.white); c.setStrokeColor(LINE); c.roundRect(x,y,cw,ch,3*mm,fill=1,stroke=1)
            c.setFillColor(GREEN); c.circle(x+8*mm,y+ch-9*mm,4*mm,fill=1,stroke=0)
            c.setFillColor(colors.white); c.setFont(FONT_B,7); c.drawCentredString(x+8*mm,y+ch-11.3*mm,item[0])
            c.setFillColor(INK); c.setFont(FONT_B,12); c.drawString(x+15*mm,y+ch-11*mm,item[1])
            yy=y+ch-20*mm
            for label,value in [('Guest action',item[2]),('Friction',item[3]),('Design response',item[4])]:
                c.setFillColor(GREEN); c.setFont(FONT_B,7); c.drawString(x+5*mm,yy,label.upper()); yy-=3.7*mm
                used=paragraph(c,value,x+5*mm,yy,cw-10*mm,7.5,9.5,INK)
                yy-=used+3*mm
        if page == 1:
            c.setStrokeColor(GREEN); c.setFillColor(GREEN); c.setLineWidth(1.2)
            upper_y = top - ch/2
            lower_y = top - ch - 5*mm - ch/2
            for col in range(3):
                gap_mid = margin + (col+1)*cw + col*gap + gap/2
                c.line(gap_mid-2*mm,upper_y,gap_mid+2*mm,upper_y)
                p=c.beginPath(); p.moveTo(gap_mid+2*mm,upper_y); p.lineTo(gap_mid,upper_y+1.4*mm); p.lineTo(gap_mid,upper_y-1.4*mm); p.close()
                c.drawPath(p,fill=1,stroke=0)
                c.line(gap_mid+2*mm,lower_y,gap_mid-2*mm,lower_y)
                p=c.beginPath(); p.moveTo(gap_mid-2*mm,lower_y); p.lineTo(gap_mid,lower_y+1.4*mm); p.lineTo(gap_mid,lower_y-1.4*mm); p.close()
                c.drawPath(p,fill=1,stroke=0)
            turn_x = margin + 3*(cw+gap) + cw/2
            c.line(turn_x,top-ch-1*mm,turn_x,top-ch-4*mm)
            p=c.beginPath(); p.moveTo(turn_x,top-ch-4*mm); p.lineTo(turn_x-1.4*mm,top-ch-2*mm); p.lineTo(turn_x+1.4*mm,top-ch-2*mm); p.close()
            c.drawPath(p,fill=1,stroke=0)
        else:
            c.setStrokeColor(GREEN); c.setFillColor(GREEN); c.setLineWidth(1.2)
            mid_y = top - ch/2
            for col in range(2):
                gap_mid = margin + (col+1)*cw + col*gap + gap/2
                c.line(gap_mid-2*mm,mid_y,gap_mid+2*mm,mid_y)
                p=c.beginPath(); p.moveTo(gap_mid+2*mm,mid_y); p.lineTo(gap_mid,mid_y+1.4*mm); p.lineTo(gap_mid,mid_y-1.4*mm); p.close()
                c.drawPath(p,fill=1,stroke=0)
        if page==2:
            c.setFillColor(PALE); c.roundRect(18*mm,20*mm,w-36*mm,25*mm,3*mm,fill=1,stroke=0)
            c.setFillColor(GREEN); c.setFont(FONT_B,7.5); c.drawString(23*mm,36*mm,'CROSS-CUTTING GUARDRAIL')
            paragraph(c,'Keep the booking reference, dates and chosen unit attached to messages, extension quotes and feedback. Recheck availability before accepting a price change.',23*mm,32*mm,w-46*mm,8.3,10.5,GREEN)
        c.showPage()
    c.save()

def photo_bytes(name):
    candidates=[ROOT/'assets'/'photos'/name]
    for p in candidates:
        if p.exists():
            im=Image.open(p).convert('RGB'); out=BytesIO(); im.save(out,format='JPEG',quality=88); out.seek(0); return out
    return None

def screen_bytes(name, crop=None):
    p=DOCS/'screens'/'current'/name
    if not p.exists(): return None
    with Image.open(p) as source:
        im=source.convert('RGB')
        if crop: im=im.crop(crop)
        out=BytesIO(); im.save(out,format='PNG',optimize=True); out.seek(0); return out

def design_pdf(path):
    size=A4; w,h=size; c=canvas.Canvas(str(path),pagesize=size)
    screens=[
      ('Search','Destination or a described trip, a date range and the number of adults, children and rooms.','The home screen introduces the trip search before the guest compares stays.','01-home.png'),
      ('Results','Compare stays, filters, sorting, trip styles and all-in prices.','The real result cards show nightly guidance and the stay total with taxes included.','02-results.png'),
      ('Property','Gallery, representative-photo disclosure, rooms, amenities, policies and reviews.','Natura is named as the real Sociotels property; its displayed photos remain representative stock.','03-property.png'),
      ('Room and bed','Choose a room type and an exact available bed; meals and rate terms follow below.','The selected bunk is highlighted. Occupancy, meal plans and cancellation choices are handled in this live flow.','04-room.png'),
      ('Guest details','Enter the lead guest, contact, arrival details and optional requests.','The capture uses fictional demo contact details. Optional extras remain unselected.','05-guest.png'),
      ('Review','See the itemised total, booking fee, payment timing and dated cancellation terms.','This illustrative Hampi quote uses the 5% demo tax assumption. PIB states eligible accommodation at or below ₹7,500 per unit per day is taxed at 5%; confirm each property’s setup before launch.','06-review.png'),
      ('Payment','Choose UPI, card or net banking; this capture shows a declined UPI payment.','The mock checkout says no money was taken and offers a retry or another method.','07-payment-declined.png'),
      ('Confirmation','Review the booking reference, selected bed, dates, paid amount and next steps.','This is the completed mock booking; payment and confirmation messaging are simulated.','08-confirmation.png'),
      ('My trips','Find upcoming stays and open a booking to manage it.','The live Trips list shows seeded and newly created demo bookings.','09-trips.png'),
      ('Messages','Read and reply to a property conversation on the booking.','This thread is seeded demo content; messaging and WhatsApp handoff are simulated.','10-messages.png'),
      ('Extend','Request extra nights on the current room or consider alternatives.','The screenshot shows a two-night quote; availability is checked again before any extension.','11-extend.png'),
      ('Feedback','Rate a completed stay and optionally share a review.','Overall and category ratings are unselected. An overall rating is required before a review can be posted.','12-feedback.png'),
      ('Host dashboard','Review occupancy, arrivals, bed inventory and guest messages.','The owner view is a concept screen with simulated inventory and demo bookings.','13-host.png'),
    ]
    c.setFillColor(BG); c.rect(0,0,w,h,fill=1,stroke=0)
    c.setFillColor(GREEN); c.rect(0,h-7*mm,w,7*mm,fill=1,stroke=0)
    c.setFillColor(INK); c.setFont(DISPLAY_B,25); c.drawString(18*mm,h-26*mm,'A stay, designed around clarity')
    c.setFillColor(MUTED); c.setFont(FONT,10); c.drawString(18*mm,h-34*mm,'Live browser captures of booking, post-stay and host journeys')
    c.setFillColor(PALE); c.roundRect(18*mm,h-67*mm,w-36*mm,24*mm,4*mm,fill=1,stroke=0)
    c.setFillColor(GREEN); c.setFont(FONT_B,11); c.drawString(23*mm,h-51*mm,'WARM WHITE   INK   DEEP GREEN')
    c.setFillColor(INK); c.setFont(FONT,9); c.drawString(23*mm,h-59*mm,'Instrument Serif headings  /  Instrument Sans interface  /  shared tokens in src/styles/tokens.css')
    c.setFillColor(MUTED); c.setFont(FONT,8); c.drawString(18*mm,h-74*mm,'Screen pages use real prototype captures at a 393 x 852 mobile viewport.')
    c.setFillColor(colors.white); c.setStrokeColor(LINE); c.roundRect(18*mm,h-115*mm,w-36*mm,35*mm,4*mm,fill=1,stroke=1)
    paragraph(c,'Screenshots show the live interface, not drawn mockups. Some pages are captured at the relevant scroll position so the selected state or key information is visible. Price, availability and booking data are simulated.',23*mm,h-86*mm,w-46*mm,9,12,INK)
    c.showPage()
    for no,(name,desc,response,image_name) in enumerate(screens,1):
        c.setFillColor(BG); c.rect(0,0,w,h,fill=1,stroke=0); c.setFillColor(GREEN); c.rect(0,h-7*mm,w,7*mm,fill=1,stroke=0)
        section='BOOKING FLOW' if no<=8 else ('AFTER BOOKING' if no<=12 else 'HOST VIEW')
        c.setFillColor(MUTED); c.setFont(FONT_B,9); c.drawString(18*mm,h-20*mm,f'SCREEN {no:02d}  /  {section}')
        c.setFillColor(INK); c.setFont(DISPLAY_B,24); c.drawString(18*mm,h-32*mm,name)
        # Direct screenshot of the running prototype at the mobile viewport.
        fx=18*mm; fy=69*mm; fw=72*mm; fh=152*mm
        c.setFillColor(colors.white); c.setStrokeColor(LINE); c.roundRect(fx,fy,fw,fh,5*mm,fill=1,stroke=1)
        shot=screen_bytes(image_name)
        if shot: c.drawImage(ImageReader(shot),fx+0.8*mm,fy+0.8*mm,fw-1.6*mm,fh-1.6*mm,mask='auto',preserveAspectRatio=True,anchor='c')
        c.setFillColor(MUTED); c.setFont(FONT,6.5); c.drawString(fx,fy-4*mm,'LIVE CAPTURE  /  MOBILE VIEW')
        tx=106*mm; tw=w-tx-18*mm
        c.setFillColor(GREEN); c.setFont(FONT_B,9); c.drawString(tx,h-52*mm,'PURPOSE')
        paragraph(c,desc,tx,h-58*mm,tw,11,15,INK)
        c.setFillColor(GREEN); c.setFont(FONT_B,9); c.drawString(tx,h-105*mm,'DESIGN DECISION')
        paragraph(c,response,tx,h-111*mm,tw,11,15,INK)
        c.setStrokeColor(LINE); c.line(18*mm,13*mm,w-18*mm,13*mm); c.setFillColor(MUTED); c.setFont(FONT,7); c.drawString(18*mm,8*mm,'SOCIOTELS  /  LIVE PROTOTYPE CAPTURES'); c.drawRightString(w-18*mm,8*mm,str(no+1))
        c.showPage()
    c.save()

def presentation_pdf(path):
    w,h=960,540; c=canvas.Canvas(str(path),pagesize=(w,h))
    def box(x,y,bw,bh,fill=colors.white,stroke=LINE,r=14):
        c.setFillColor(fill)
        if stroke: c.setStrokeColor(stroke)
        c.roundRect(x,y,bw,bh,r,fill=1,stroke=1 if stroke else 0)
    def label(text,x,y,size=11,color=INK,font=FONT_B):
        c.setFillColor(color); c.setFont(font,size); c.drawString(x,y,text)
    def para(text,x,y,bw,size=12,leading=16,color=INK,bold=False):
        return paragraph(c,text,x,y,bw,size,leading,color,bold)
    def chip(text,x,y,fill=PALE,color=GREEN):
        tw=pdfmetrics.stringWidth(text,FONT_B,9)+20
        c.setFillColor(fill); c.roundRect(x,y,tw,23,11,fill=1,stroke=0); label(text,x+10,y+7,9,color,FONT_B)
        return tw
    def shell(n,section,title):
        c.setFillColor(BG); c.rect(0,0,w,h,fill=1,stroke=0)
        c.setFillColor(GREEN); c.rect(0,h-8,w,8,fill=1,stroke=0)
        label(section.upper(),58,498,9,GREEN)
        label(title,58,455,28,INK,DISPLAY_B)
        c.setStrokeColor(LINE); c.line(58,36,w-58,36)
        label('SOCIOTELS  /  FELLOWSHIP ASSESSMENT  /  DEMO DATA',58,20,8,MUTED,FONT)
        c.setFillColor(MUTED); c.setFont(FONT,8); c.drawRightString(w-58,20,str(n))
    def image(name,x,y,bw,bh):
        im=photo_bytes(name)
        if im: c.drawImage(ImageReader(im),x,y,bw,bh,mask='auto',preserveAspectRatio=False)
    def screen_image(name,x,y,bw,bh,crop=None):
        im=screen_bytes(name,crop)
        if not im: return
        reader=ImageReader(im); iw,ih=reader.getSize(); scale=min(bw/iw,bh/ih)
        dw,dh=iw*scale,ih*scale
        c.drawImage(reader,x+(bw-dw)/2,y+(bh-dh)/2,dw,dh,mask='auto')
        c.setStrokeColor(LINE); c.rect(x+(bw-dw)/2,y+(bh-dh)/2,dw,dh,fill=0,stroke=1)
    def bullet(text,x,y,bw,size=11,color=INK):
        c.setFillColor(GREEN); c.circle(x+4,y-3,3,fill=1,stroke=0)
        return para(text,x+16,y+2,bw-16,size,size*1.36,color)

    # 1. Cover
    c.setFillColor(BG); c.rect(0,0,w,h,fill=1,stroke=0); image('v-cliff-1600.avif',w*.48,0,w*.52,h)
    c.setFillColor(GREEN); c.rect(0,0,w*.53,h,fill=1,stroke=0)
    label('SOCIOTELS  /  PRODUCT & TECHNOLOGY FELLOWSHIP',58,470,9,colors.white)
    para('A stay, designed\naround clarity',58,390,390,36,42,colors.white,True)
    para('A photo-led guest journey prototype with bed-level choice, transparent pricing and a connected stay experience.',58,260,360,16,23,colors.HexColor('#E7F0ED'))
    chip('FUNCTIONAL PROTOTYPE',58,144,colors.white,GREEN)
    label('Nafeeza Zakir  ·  Prototype v3  ·  December 2026',58,63,9,colors.white,FONT)
    c.showPage()

    # 2. Problem frame
    shell(2,'01  /  Opportunity','The journey has two sides')
    box(58,188,402,222,colors.white,LINE,16); box(500,188,402,222,colors.white,LINE,16)
    chip('GUEST',80,374); label('“Can I trust this stay and price?”',80,328,18,INK,DISPLAY_B)
    bullet('Compare beds and rooms across different rules.',82,295,350,11)
    bullet('Know the full amount before checkout.',82,264,350,11)
    bullet('Keep communicating when plans change.',82,233,350,11)
    chip('PROPERTY TEAM',522,374); label('“Can I run this without extra admin?”',522,328,18,INK,DISPLAY_B)
    bullet('Coordinate beds and rooms across channels.',524,295,350,11)
    bullet('Handle repeat questions and stay changes.',524,264,350,11)
    bullet('Bring guests back through a direct relationship.',524,233,350,11)
    box(58,92,844,68,PALE,None,14)
    para('Product hypothesis: one journey can connect discovery, unit-level booking and post-stay communication. The size of these problems still needs guest and owner validation.',80,140,800,13,18,GREEN)
    c.showPage()

    # 3. Evidence and limits
    shell(3,'02  /  Research','What the evidence says — and does not say')
    cards=[
      ('AIRBNB  ·  APR 2025','Total price with fees became its worldwide default.','Fees are shown before taxes; tax timing varies by region. Product pattern, not outcome study.'),
      ('LOCALCIRCLES  ·  2019','60% of poll respondents said travel apps did not disclose convenience fees upfront.','Older, self-selected poll across travel apps; not representative or specific to one portal.'),
      ('INDIA  ·  2023 GUIDELINES','False urgency and drip pricing are named dark patterns.','Regulatory design constraint, not proof of user preference or legal advice.'),
    ]
    for i,(tag,claim,limit) in enumerate(cards):
        x=58+i*282; box(x,162,264,248,colors.white,LINE,14); label(tag,x+18,380,8,GREEN)
        para(claim,x+18,350,228,16,21,INK,True)
        c.setStrokeColor(LINE); c.line(x+18,258,x+246,258)
        label('LIMIT',x+18,236,8,MUTED); para(limit,x+18,222,228,10,14,MUTED)
    chip('DESK RESEARCH ONLY  ·  NO GUEST OR OWNER INTERVIEWS YET',58,104,colors.HexColor('#FBF1E1'),colors.HexColor('#8A5300'))
    c.showPage()

    # 4. Journey map
    shell(4,'03  /  Experience','Eight steps from search to confirmation')
    steps=[('01','Search'),('02','Results'),('03','Property'),('04','Room'),('05','Guest'),('06','Review'),('07','Payment'),('08','Confirm')]
    card_w=198; card_h=93; gap=14
    for i,(num,name) in enumerate(steps):
        col=i%4; row=i//4; x=58+col*(card_w+gap); y=294-row*125
        box(x,y,card_w,card_h,colors.white,LINE,12)
        c.setFillColor(GREEN); c.circle(x+23,y+65,13,fill=1,stroke=0); c.setFillColor(colors.white); c.setFont(FONT_B,8); c.drawCentredString(x+23,y+62,num)
        label(name,x+45,y+60,13,INK,DISPLAY_B)
        desc=['Dates + party size','Fit + total price','Photos + policies','Exact bed + rate','Validated contact','Terms + deposit','Mock methods','Reference + next step'][i]
        para(desc,x+17,y+38,164,9.5,13,MUTED)
    chip('AFTER THE BOOKING',58,107)
    label('Messages',228,114,11,INK); label('→',300,113,12,GREEN); label('Extend',327,114,11,INK); label('→',382,113,12,GREEN); label('Feedback',410,114,11,INK)
    para('The eight-stage journey has three discovery screens before checkout; the in-flow stepper covers the remaining five phases. The price summary persists as guests move back.',570,130,300,10,14,MUTED)
    c.showPage()

    # 5. Price clarity
    shell(5,'04  /  Trust','The total stays visible as the guest decides')
    box(58,102,240,333,colors.white,LINE,16)
    screen_image('06-review.png',74,107,208,323,crop=(0,60,378,710))
    label('DETAIL FROM LIVE MOBILE SCREEN',70,83,7,GREEN)
    label('Actual review price and payment choices',330,389,15,INK,DISPLAY_B)
    y=350
    for text in ['Hampi bed: ₹480 x 1 bed x 3 nights = ₹1,440 before tax.','GST (5%, demo assumption): ₹72.','Booking fee: ₹0.','All-in total: ₹1,512.','Pay 30% now is offered as an alternative.']:
        y-=bullet(text,332,y,555,11.5)+15
    para('The demo applies 5% as an illustrative assumption. PIB states eligible accommodation at or below ₹7,500 per unit per day is taxed at 5%; confirm each property’s treatment before launch. Amounts and property data are simulated.',332,115,540,9,12,MUTED)
    c.showPage()

    # 6. Visual language
    shell(6,'05  /  Interface','Photography carries the colour')
    box(58,112,512,303,colors.white,LINE,14)
    screen_image('01-home-desktop.png',72,114,484,299)
    label('ACTUAL HOME SCREEN  /  DESKTOP CAPTURE',614,389,8,GREEN)
    for y,swatch,name in [(345,colors.HexColor('#FAF9F6'),'Warm white'),(312,colors.HexColor('#1B1E24'),'Ink'),(279,GREEN,'Deep green')]:
        c.setFillColor(swatch)
        if name == 'Warm white': c.setStrokeColor(LINE); c.setLineWidth(.7)
        else: c.setStrokeColor(swatch)
        c.roundRect(614,y,20,20,4,fill=1,stroke=1)
        label(name,645,y+4,11,INK,DISPLAY_B)
    para('Instrument Serif headings, Instrument Sans UI and a shared token system for colour, spacing, corners and motion.',614,241,270,11,15,INK)
    chip('150–350 MS MOTION  ·  REDUCED-MOTION AWARE',614,154)
    para('Photos are licensed Unsplash stock, disclosed as representative. Replace them with property-owned images before launch.',614,119,270,9.5,13,MUTED)
    c.showPage()

    # 7. Prototype evidence
    shell(7,'06  /  What works now','Rules are real inside a simulated system')
    box(58,116,526,300,colors.white,LINE,16)
    y=373
    for text in ['Eight-step booking with retained guest input','Exact unit selection and guest occupancy checks','Meal plans, flexible / non-refundable rates','Itemised total, dated cancellation and 30% deposit','Mock UPI, card and net-banking decline / retry']:
        y-=bullet(text,82,y,470,11.5)+14
    box(618,116,284,300,PALE,None,16)
    label('18 / 18',646,343,34,GREEN,DISPLAY_B); label('domain unit tests pass',646,318,11,INK)
    c.setStrokeColor(colors.HexColor('#C9D9D3')); c.line(646,294,872,294)
    label('MANUAL BROWSER REVIEW',646,269,8,GREEN)
    para('Full mock booking through confirmation, including declined UPI and retry. Desktop and phone-width layouts were checked; no console errors were observed.',646,255,220,10.5,15,INK)
    chip('NO AUTOMATED BROWSER TESTS YET',646,147,colors.white,GREEN)
    c.showPage()

    # 8. Architecture
    shell(8,'07  /  Technology','Prototype now; production path next')
    label('CURRENT DEMO',58,400,9,GREEN); label('PROPOSED PRODUCTION',508,400,9,GREEN)
    for x,y,bw,bh,title,sub in [(58,287,182,78,'Browser UI','HTML · CSS · JS'),(276,287,182,78,'Domain modules','Inventory · pricing · occupancy'),(58,170,182,68,'Local storage','Demo state only'),(508,287,176,78,'Guest web app','Responsive frontend'),(718,287,184,78,'Laravel API','PHP · JSON'),(718,170,184,68,'SQL + Redis','Transactional inventory')]:
        box(x,y,bw,bh,colors.white,LINE,12); label(title,x+14,y+46,12,INK,DISPLAY_B); para(sub,x+14,y+31,bw-28,8.5,12,MUTED)
    c.setStrokeColor(GREEN); c.setLineWidth(1.5); c.line(240,326,276,326); c.line(367,287,150,238)
    c.setStrokeColor(GREEN); c.line(684,326,718,326); c.line(810,287,810,238)
    for x,y,label_text in [(508,107,'Gateway + webhook'),(654,107,'AxisRooms sync'),(800,107,'WhatsApp + email')]:
        box(x,y,126,43,PALE,None,10); label(label_text,x+8,y+16,7.5,GREEN,FONT)
    para('Payment, messaging and channel sync are mocks today. A production server must reprice on the backend, use idempotent webhooks and enforce a unique bed-night booking guard.',58,101,405,10,14,MUTED)
    c.showPage()

    # 9. Scale plan
    shell(9,'08  /  Scale','Grow through operating discipline')
    stages=[('1–3','PROVE','Manual onboarding\nDirect booking\nChannel sync pilot'),('4–20','STANDARDISE','Bulk import\nHost MIS + support inbox\nAutomated test pipeline'),('20–100','SCALE','Search + background jobs\nRole controls + audit log\nMonitoring + city rules')]
    for i,(num,title,body) in enumerate(stages):
        x=58+i*284; box(x,224,264,190,colors.white,LINE,14); chip(num+' PROPERTIES',x+18,371)
        label(title,x+18,338,16,INK,DISPLAY_B); para(body.replace('\n','<br/>'),x+18,315,225,11,17,MUTED)
    label('NEXT 12 MONTH PRIORITIES',58,176,10,GREEN)
    for i,(title,sub) in enumerate([('01  Channel inventory','Reduce conflicts across direct + OTA bookings.'),('02  WhatsApp journey','Confirm, check in, extend and hand off to staff.'),('03  Longer stays','Monthly plans, community and repeat visits.')]):
        x=58+i*284; label(title,x,147,10,INK,FONT_B); para(sub,x,134,245,8.7,12,MUTED)
    c.showPage()

    # 10. Close and candid next steps
    shell(10,'09  /  Next','Validate the need, then connect the systems')
    box(58,143,398,271,colors.white,LINE,16); label('VALIDATE WITH PEOPLE',82,382,11,GREEN)
    y=350
    for text in ['Interview guests who have stayed at Natura.','Walk through bed selection and extension tasks.','Review enquiry and booking work with the manager.','Replace stock imagery with property-owned photos.']:
        y-=bullet(text,84,y,345,10.5)+13
    box(490,143,412,271,PALE,None,16); label('BUILD NEXT',514,382,11,GREEN)
    y=350
    for text in ['PHP API + transactional inventory guard.','Payment gateway test mode and webhook handling.','Automated browser journey and accessibility review.','Decide security, privacy and live-operations ownership.']:
        y-=bullet(text,516,y,350,10.5)+13
    label('MY CONTRIBUTION',58,106,8,GREEN); para('I chose the photo-led direction and total-price-first approach, defined the booking journey, and added occupancy, meal-plan and rate-plan rules.',58,95,810,9.5,13,INK)
    label('TOOLS',58,70,8,GREEN); para('Claude Code · OpenAI Codex · Google Antigravity · Grok and Consensus research drafts',58,59,810,8.5,11,INK)
    para('GitHub: github.com/Nafeeza-25/sociotels-guest-journey  ·  Live: nafeeza-25.github.io/sociotels-guest-journey/',58,49,844,8,10,INK)
    c.showPage()
    c.save()

def main():
    md_pdf(DOCS/'01-problem-statement-and-research.md',DOCS/'01-problem-statement-and-research.pdf','Task A: Product research and problem identification','Sociotels Product & Technology Fellowship  /  Nafeeza Zakir')
    md_pdf(DOCS/'03-technical-note.md',DOCS/'03-technical-note.pdf','Tasks E & F: Technical note and future scalability','Sociotels Product & Technology Fellowship  /  Nafeeza Zakir')
    journey_pdf(DOCS/'02-user-journey-map.pdf')
    design_pdf(DOCS/'04-ui-ux-designs.pdf')
    presentation_pdf(DOCS/'05-final-presentation.pdf')
    print('Rebuilt Task A, journey map, technical note, UI/UX screenshot PDF, and final presentation PDFs.')

if __name__=='__main__': main()
