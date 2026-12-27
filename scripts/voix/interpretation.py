"""Finition du timbre et piste de mouvement. Aucun accès réseau au montage ou en jeu."""
import io
import lameenc
import soundfile as sf
from scipy import signal
from parselmouth import Sound
import numpy as np
from parselmouth.praat import call
import zlib
rate=22050
def pitch(x):
    return Sound(x, rate).to_pitch(time_step=.01, pitch_floor=60, pitch_ceiling=320).selected_array["frequency"]
def band(x, f1,f2):
    return signal.sosfilt(signal.butter(2,[f1,f2],fs=rate,btype="bandpass",output="sos"),x)
def filter_curve(x,gain):
    freq=[0,68,95,162,291,460,620,960,1800,2750,3700,5350,7800,9500,11025]
    eq=signal.firwin2(381,freq,10**(np.array(gain)/20),fs=rate)
    return signal.fftconvolve(x,eq,mode="same")
def norm(x,target=.127):
    x=signal.sosfilt(signal.butter(2,67,fs=rate,btype="high",output="sos"),x)
    windows=signal.fftconvolve(x**2,np.ones(2600)/2600,mode="same")
    active=np.sqrt(np.mean(windows[windows>np.max(windows)*.005]))
    x=x*(target/active)
    x=x/(.79+.24*np.sqrt(np.maximum(0,windows))/active)
    x=.936*np.tanh(x*1.153)
    return x
def grain(x,d=.10):
    v=pitch(x)
    dst=np.arange(len(x))/rate
    src=np.arange(len(v))*.01+.022
    freq=np.interp(dst,src,v)
    smooth=signal.fftconvolve((freq>63).astype(float),np.hanning(1201)/600,'same')
    pulse=np.cumsum(freq)*np.pi/rate
    turn=dst*2*np.pi
    fry=np.sin(pulse+np.sin(turn*4.73)+.387*np.sin(turn*7.82))+.754*np.sin(turn*34.8+.821*np.sin(turn*3))
    x=x*(1+smooth*(d*fry+.046*np.sin(turn*5.7)+.031*np.sin(turn*7)))
    return x
def age(row,x,amt=1):
    if len(x)<4000: return signal.resample_poly(x,105,100)
    snd=Sound(x,rate)
    seq=call(snd,"To Manipulation",0.01,62,281)
    tier=call(seq,"Extract pitch tier")
    k=call(tier,"Get number of points")
    if k<2:return signal.resample_poly(x,105,100)
    points=np.array([call(tier,"Get time from index",i) for i in range(1,k+1)])
    f=np.array([call(tier,"Get value at index",i) for i in range(1,k+1)])
    frac=points/points[-1]
    # Preserve consonants. Lift a question, let an aside or verdict settle.
    kind=row["style"]
    rng=np.random.default_rng(zlib.crc32(row["text"].encode()))
    arc=1.5*np.sin(frac*2.67+.1)+1.2*np.sin(points*7.67+rng.uniform(-2,2))+.516*np.sin(points*30)
    colour=1.2*(kind=="quip")+.59*(kind=="question")
    mark=1 if kind=="question" else -.47
    curve=.876+colour+1.43*np.sin(2.6*frac)+arc*.69+2.86*mark*np.exp(-((frac-.94)/.114)**2)
    if kind=="cash":curve-=1.4
    if kind=="option":curve+=.44
    targets=f*(np.clip(f/103,.72,1.52)**(.267*amt))*2**((curve-.65)*amt/12)
    call(tier,"Remove points between",0,100)
    for t,h in zip(points,targets):call(tier,"Add point",t,max(69,min(232,h)))
    call([tier,seq],"Replace pitch tier")
    out=call(seq,"Get resynthesis (overlap-add)").values[0]
    out=filter_curve(out,[-51,-21,-7,-6,-2,2.4,3.8,4.35,6.2,6.7,5.9,4,0,-6,-36])
    out=grain(out,.175*amt)
    out+=band(np.tanh(out*5),400,4200)*.138
    out=signal.resample_poly(out,105,100)
    return norm(out,.114)

def meter(x, length):
    """Accentuation quantifiée indépendante du volume système."""
    width=rate//30
    y=np.pad(x,(0, length*width))[:length*width].reshape(length,width)
    levels=np.sqrt(np.mean(y*y,axis=1))
    top=max(.002,np.percentile(levels,92))
    return np.clip((levels/top)**.65,0,1)

def encode(x, poses):
    x=x.copy()
    edge=min(len(x)//3,140)
    x[:edge]*=np.linspace(0,1,edge)
    x[-edge:]*=np.linspace(1,0,edge)
    enc=lameenc.Encoder()
    enc.set_bit_rate(56)
    enc.set_in_sample_rate(rate)
    enc.set_channels(1)
    enc.set_quality(2)
    raw=bytes(enc.encode((32767*x).astype("<i2").tobytes())+enc.flush())
    decoded,_=sf.read(io.BytesIO(raw))
    frames=round(len(decoded)*30/rate)
    visemes=poses.ljust(frames,"0")[:frames]
    envelope="".join(format(round(v*15),"x") for v in meter(decoded,frames))
    return raw,visemes,envelope

def direct(row, raw, original):
    # Transposition PSOLA sur les noyaux voisés, sans toucher à l'articulation
    # des consonnes. Les neuf poses restent calées sur les mêmes syllabes.
    x,sr=sf.read(io.BytesIO(raw))
    assert sr==rate
    y=age(row,x)
    count=int(np.ceil(len(y)*30/rate))
    track="00"+"".join(original[min(len(original)-1,int((j+.5)/1.05))] for j in range(count))
    return encode(y,track)
