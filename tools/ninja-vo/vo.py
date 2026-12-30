import json,os,re,math,subprocess,concurrent.futures as cf
import sys,tempfile
HERE=os.path.dirname(os.path.abspath(__file__))
SP=tempfile.mkdtemp(prefix='ninjavo')
OUT=os.path.join(HERE,'../../ninja-journey/vo')
os.makedirs(OUT,exist_ok=True);os.makedirs(SP+'/raw',exist_ok=True)
def fnv(s):
    h=0x811c9dc5
    for b in s.encode('utf-16-le'):
        pass
    # match JS: iterate UTF-16 code units
    h=0x811c9dc5
    u=s.encode('utf-16-le')
    for i in range(0,len(u),2):
        cu=u[i]|(u[i+1]<<8)
        h^=cu;h=(h*0x01000193)&0xffffffff
    return '%08x'%h
# who: (f0 Hz, timbre cents, wpm, reverb mix, distortion preset, low shelf dB)
CAST={'narr':(118,-240,168,8,-1,3),'sensei':(98,-380,140,14,-1,4),'lava':(138,-190,196,0,-1,2),'storm':(152,-140,214,0,-1,1),
 'light':(122,-280,170,0,-1,3),'rock':(186,0,176,0,-1,0),'snow':(238,110,186,0,-1,-1),'all':(150,-90,182,6,-1,1),'kedem':(130,-220,168,4,-1,2),
 'boss':(84,-480,148,30,4,5),'count':(96,-430,154,24,-1,4),
 'v3':(176,40,164,26,-1,-1),'v4':(100,-400,156,22,-1,4),'v5':(168,-60,170,24,-1,0),'v6':(110,-330,176,18,-1,3),'v7':(92,-420,150,22,-1,5),
 'v8':(104,-350,166,30,4,3),'v9':(88,-460,146,28,-1,5),'v10':(80,-520,140,34,4,6)}
def pbas(f0,cents):
    f=f0/(2**(cents/1200))  # synth pitch before timbre shift
    return max(22,min(62,round(42+math.log2(f/176)*12/0.514)))
def clean(t):
    t=re.sub(r'[^֐-׿0-9A-Za-z\s.,!?\-:״׳"\'()]','',t)
    return re.sub(r'\s+',' ',t).strip()
L=json.load(open(sys.argv[1]))
U={}
if True:
    for w,t,d in L:
        k=fnv(w+'|'+t)
        if os.path.exists(f'{OUT}/{k}.m4a'):continue
        if k not in U or d<U[k][2]:U[k]=(w,t,d)
def dur(p):
    o=subprocess.run(['afinfo',p],capture_output=True,text=True).stdout
    return float(re.search(r'estimated duration: ([\d.]+)',o).group(1))
def gen(item):
    k,(w,t,d)=item
    f0,ce,wpm,rv,ds,lo=CAST.get(w,CAST['narr'])
    raw=f'{SP}/raw/{k}.aiff';slot=d+.2
    rate=wpm
    for _ in range(3):
        subprocess.run(['say','-v','Carmit','-r',str(rate),'-o',raw,f'[[pbas {pbas(f0,ce)}]] {clean(t)}'],check=True)
        x=dur(raw)
        if x<=slot or rate>=wpm*1.4:break
        rate=min(int(wpm*1.4),int(rate*x/slot)+6)
    return f'{raw}\t{OUT}/{k}.m4a\t{ce}\t{rv}\t{ds}\t{lo}',(k,w,round(x,2),round(d,2),rate)
with cf.ThreadPoolExecutor(8) as ex:res=list(ex.map(gen,U.items()))
open(SP+'/jobs.tsv','w').write('\n'.join(r[0].replace(f'{OUT}/',SP+'/fx_') for r in res))
over=[r[1] for r in res if r[1][2]>r[1][3]+.2]
print(len(res),'new lines; over slot:',len(over))
if res:
    fx=os.path.join(SP,'fx');subprocess.run(['swiftc','-O',os.path.join(HERE,'fx.swift'),'-o',fx],check=True)
    lines=open(SP+'/jobs.tsv').read().split('\n');chunks=[lines[i::8] for i in range(8)]
    ps=[]
    for i,c in enumerate(chunks):
        if not c:continue
        open(f'{SP}/j{i}.tsv','w').write('\n'.join(c));ps.append(subprocess.Popen([fx,f'{SP}/j{i}.tsv']))
    for p in ps:p.wait()
    def conv(k):subprocess.run(['afconvert','-f','m4af','-d','aac@22050','-b','32000','-c','1',f'{SP}/fx_{k}.m4a',f'{OUT}/{k}.m4a'],check=True)
    with cf.ThreadPoolExecutor(8) as ex:list(ex.map(conv,U.keys()))
ix=sorted(f[:-4] for f in os.listdir(OUT) if f.endswith('.m4a'))
json.dump(ix,open(OUT+'/index.json','w'));print('index:',len(ix))
