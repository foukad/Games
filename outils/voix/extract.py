import json,re
d=json.loads(json.loads(open('/tmp/voices/dump.json').read()));F=dict(d['fn'])
src=open('/mnt/project-files/fc-star-27/index.html',encoding='utf-8').read()
def parse_tpl(s,i):
    # s[i]=='`' ; returns (literal parts, exprs, end)
    i+=1;parts=[];cur='';exprs=[]
    while i<len(s):
        c=s[i]
        if c=='\\':cur+=s[i+1];i+=2;continue
        if c=='`':parts.append(cur);return parts,exprs,i+1
        if c=='$' and s[i+1]=='{':
            parts.append(cur);cur='';j=i+2;dep=1;start=j
            while dep:
                ch=s[j]
                if ch in '\'"':
                    q=ch;j+=1
                    while s[j]!=q:
                        j+=2 if s[j]=='\\' else 1
                elif ch=='`':
                    _,_,j=parse_tpl(s,j);continue
                elif ch=='{':dep+=1
                elif ch=='}':dep-=1
                j+=1
            exprs.append(s[start:j-1]);i=j;continue
        cur+=c;i+=1
    raise Exception('unterminated')
def strings(s):
    out=[];i=0
    while i<len(s):
        c=s[i]
        if c=='`':
            p,e,i=parse_tpl(s,i);out+=p
            for x in e:out+=strings(x)
            continue
        if c in '\'"':
            q=c;j=i+1;t=''
            while s[j]!=q:
                if s[j]=='\\':t+=s[j+1];j+=2
                else:t+=s[j];j+=1
            if ' ' in t or re.search(r"[A-Za-zéè]{4,}",t):out.append(t)
            i=j+1;continue
        i+=1
    return out
def frags(txt):
    t=re.sub(r'\s+',' ',txt).strip()
    t=t.strip()
    return t
P=set();J=set()
for k in ['com','comNarr','comPass','statLine','gctx','scoreLine','minute']:
    for t in strings(F[k]):
        f=frags(t)
        if re.search(r'[A-Za-zÀ-ÿ]',f):P.add(f)
for t in strings(F['consult']):
    f=frags(t)
    if re.search(r'[A-Za-zÀ-ÿ]',f):J.add(f)
# step 'say(pick([' phrases
i=src.find("say(pick([`Le temps est écoulé");j=src.find('])',i);
for t in strings(src[i+9:j+1]):P.add(frags(t))
# scoreLine fragments needed by Jessica too
for t in strings(F['scoreLine'])+strings(F['minute']):
    f=frags(t)
    if re.search(r'[A-Za-zÀ-ÿ]',f):J.add(f)
names=set()
for k,v in d['names'].items():
    for n in v:names.add(n)
teams=set(d['teams'])
bench=set()
for k,v in d['subp'].items():
    for n in v.split(','):bench.add(n.strip())
num=[str(i) for i in range(0,101)]
mins=[f'{m}e minute' for m in range(1,91)]
junk={'goal','save','miss','foul','yellow','red','post','ctx','idle'}
P={x for x in P if x not in junk};J={x for x in J if x not in junk}
out={'P':sorted(P),'J':sorted(J),'names':sorted(names|bench),'teams':sorted(teams),'num':num+d['numw'],'mins':mins}
json.dump(out,open('/tmp/vx/frag.json','w'),ensure_ascii=False,indent=0)
for k,v in out.items():print(k,len(v),sum(len(x) for x in v))
print(sorted(P)[:40])
