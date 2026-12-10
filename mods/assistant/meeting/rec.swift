// Records a meeting: the computer's sound (the other people on a call) and the microphone (the room,
// you), each to its own file in the folder given, until SIGINT or SIGTERM. Uses ScreenCaptureKit
// (macOS 15 or later for the microphone); the first run asks for Screen & System Audio Recording and
// Microphone access for the app that started it. No video is kept.
//
//   meetrec <folder>      writes <folder>/system.caf and <folder>/mic.caf
//
// meeting.sh builds it (swiftc -O rec.swift -o meetrec) and runs it.
import AVFoundation
import Foundation
import ScreenCaptureKit

setvbuf(stdout, nil, _IOLBF, 0)

final class Recorder: NSObject, SCStreamOutput, SCStreamDelegate {
  let dir: URL
  var stream: SCStream?
  var files: [SCStreamOutputType: AVAudioFile] = [:]
  let queue = DispatchQueue(label: "meetrec.audio")

  init(dir: URL) { self.dir = dir }

  func start() async throws {
    let content = try await SCShareableContent.excludingDesktopWindows(false, onScreenWindowsOnly: false)
    guard let display = content.displays.first else { throw NSError(domain: "meetrec", code: 1, userInfo: [NSLocalizedDescriptionKey: "no display"]) }
    let filter = SCContentFilter(display: display, excludingWindows: [])
    let config = SCStreamConfiguration()
    config.capturesAudio = true
    config.excludesCurrentProcessAudio = true
    config.sampleRate = 48000
    config.channelCount = 1
    if #available(macOS 15.0, *) { config.captureMicrophone = true }
    // The smallest video there is: it can't be turned off, and nothing keeps it.
    config.width = 2
    config.height = 2
    config.minimumFrameInterval = CMTime(value: 1, timescale: 1)
    let s = SCStream(filter: filter, configuration: config, delegate: self)
    try s.addStreamOutput(self, type: .screen, sampleHandlerQueue: queue)
    try s.addStreamOutput(self, type: .audio, sampleHandlerQueue: queue)
    if #available(macOS 15.0, *) { try s.addStreamOutput(self, type: .microphone, sampleHandlerQueue: queue) }
    try await s.startCapture()
    stream = s
    print("recording")
  }

  func stop() async {
    try? await stream?.stopCapture()
    queue.sync { files.removeAll() } // closes the files
    print("stopped")
  }

  func stream(_ stream: SCStream, didOutputSampleBuffer sb: CMSampleBuffer, of type: SCStreamOutputType) {
    if type == .screen || !sb.isValid { return }
    guard let desc = sb.formatDescription, var asbd = desc.audioStreamBasicDescription,
          let format = AVAudioFormat(streamDescription: &asbd) else { return }
    try? sb.withAudioBufferList { list, _ in
      guard let pcm = AVAudioPCMBuffer(pcmFormat: format, bufferListNoCopy: list.unsafePointer) else { return }
      if files[type] == nil {
        let name = type == .audio ? "system.caf" : "mic.caf"
        files[type] = try? AVAudioFile(forWriting: dir.appendingPathComponent(name), settings: format.settings,
                                      commonFormat: format.commonFormat, interleaved: format.isInterleaved)
      }
      try? files[type]?.write(from: pcm)
    }
  }

  func stream(_ stream: SCStream, didStopWithError error: Error) {
    print("error: \(error.localizedDescription)")
    queue.sync { files.removeAll() }
    exit(1)
  }
}

guard CommandLine.arguments.count == 2 else {
  print("usage: meetrec <folder>")
  exit(2)
}
let dir = URL(fileURLWithPath: CommandLine.arguments[1], isDirectory: true)
try? FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true)
let rec = Recorder(dir: dir)

var sources: [DispatchSourceSignal] = []
for sig in [SIGINT, SIGTERM] {
  signal(sig, SIG_IGN)
  let src = DispatchSource.makeSignalSource(signal: sig, queue: .main)
  src.setEventHandler { Task { await rec.stop(); exit(0) } }
  src.resume()
  sources.append(src)
}

Task {
  do { try await rec.start() } catch {
    print("error: \(error.localizedDescription)")
    exit(1)
  }
}
dispatchMain()
