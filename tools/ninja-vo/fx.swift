import AVFoundation
// usage: fx jobs.tsv   (each line: in.aiff \t out.m4a \t cents \t reverbMix \t distPreset(-1 none) \t lowGain dB)
let lines=try! String(contentsOfFile:CommandLine.arguments[1],encoding:.utf8).split(separator:"\n")
for L in lines{
 let c=L.split(separator:"\t").map(String.init);if c.count<6{continue}
 let inF=try! AVAudioFile(forReading:URL(fileURLWithPath:c[0]));let fmt=AVAudioFormat(standardFormatWithSampleRate:44100,channels:2)!
 let eng=AVAudioEngine(),pl=AVAudioPlayerNode(),tp=AVAudioUnitTimePitch(),rv=AVAudioUnitReverb(),eq=AVAudioUnitEQ(numberOfBands:2),ds=AVAudioUnitDistortion()
 tp.pitch=Float(c[2])!;tp.rate=1
 rv.loadFactoryPreset(.mediumHall);rv.wetDryMix=Float(c[3])!
 let dp=Int(c[4])!;if dp>=0{ds.loadFactoryPreset(AVAudioUnitDistortionPreset(rawValue:dp)!);ds.wetDryMix=12}else{ds.wetDryMix=0}
 eq.bands[0].filterType = .lowShelf;eq.bands[0].frequency=220;eq.bands[0].gain=Float(c[5])!;eq.bands[0].bypass=false
 eq.bands[1].filterType = .highShelf;eq.bands[1].frequency=6500;eq.bands[1].gain = -3;eq.bands[1].bypass=false
 try! eng.enableManualRenderingMode(.offline,format:fmt,maximumFrameCount:4096)
 for n in [pl,tp,eq,ds,rv] as [AVAudioNode]{eng.attach(n)}
 eng.connect(pl,to:tp,format:fmt);eng.connect(tp,to:eq,format:fmt);eng.connect(eq,to:ds,format:fmt);eng.connect(ds,to:rv,format:fmt);eng.connect(rv,to:eng.mainMixerNode,format:fmt)
 try! eng.start()
 pl.scheduleFile(inF,at:nil);pl.play()
 let tail=AVAudioFramePosition(fmt.sampleRate*(Float(c[3])!>0 ? 0.6 : 0.1))
 let total=AVAudioFramePosition(Double(inF.length)*44100/inF.processingFormat.sampleRate)+tail
 let set:[String:Any]=[AVFormatIDKey:kAudioFormatMPEG4AAC,AVSampleRateKey:44100,AVNumberOfChannelsKey:1,AVEncoderBitRateKey:32000]
 let out=try! AVAudioFile(forWriting:URL(fileURLWithPath:c[1]),settings:set,commonFormat:.pcmFormatFloat32,interleaved:false)
 let buf=AVAudioPCMBuffer(pcmFormat:eng.manualRenderingFormat,frameCapacity:4096)!
 var peak:Float=0;var chunks:[AVAudioPCMBuffer]=[]
 while eng.manualRenderingSampleTime<total{
  let n=min(AVAudioFrameCount(4096),AVAudioFrameCount(total-eng.manualRenderingSampleTime))
  let st=try! eng.renderOffline(n,to:buf);if st != .success{break}
  let cp=AVAudioPCMBuffer(pcmFormat:AVAudioFormat(standardFormatWithSampleRate:44100,channels:1)!,frameCapacity:buf.frameLength)!;cp.frameLength=buf.frameLength
  for i in 0..<Int(buf.frameLength){let v=(buf.floatChannelData![0][i]+buf.floatChannelData![1][i])*0.5;cp.floatChannelData![0][i]=v;peak=max(peak,abs(v))}
  chunks.append(cp)}
 let g:Float=peak>0 ? 0.89/peak : 1
 for ch in chunks{for i in 0..<Int(ch.frameLength){ch.floatChannelData![0][i]*=g};try! out.write(from:ch)}
 eng.stop()
}
