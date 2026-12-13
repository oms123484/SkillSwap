import { useRef, useEffect, useState } from "react";
import "../styles/VideoCall.css";

const VideoCall = ({ localStream, remoteStream, onEndCall }) => {
  const localVideoRef = useRef(null);
  const remoteVideoRef = useRef(null);

  const toggleMicrophone = () => {
    if (!localStream) return;

    const audioTracks = localStream.getAudioTracks();

    audioTracks.forEach((track) => {
      track.enabled = isMicMuted;
    });

    setIsMicMuted(!isMicMuted);
  };

  const toggleCamera = () => {
    if (!localStream) return;

    const videoTracks = localStream.getVideoTracks();

    videoTracks.forEach((track) => {
      track.enabled = isCameraOff;
    });

    setIsCameraOff(!isCameraOff);
  };

  const [isMicMuted, setIsMicMuted] = useState(false);
  const [isCameraOff, setIsCameraOff] = useState(false);

  useEffect(() => {
    if (localVideoRef.current && localStream) {
      localVideoRef.current.srcObject = localStream;
    }
  }, [localStream]);

  useEffect(() => {
    if (remoteVideoRef.current && remoteStream) {
      remoteVideoRef.current.srcObject = remoteStream;
    }
  }, [remoteStream]);

  return (
    <div className="video-call-container">
      <div className="remote-video-wrapper">
        <video ref={remoteVideoRef} autoPlay playsInline />

        {!remoteStream && <p>Waiting for the other user...</p>}
      </div>

      <div className="local-video-wrapper">
        <video ref={localVideoRef} autoPlay playsInline muted />
      </div>

      <div className="call-controls">
        <button
          className={`call-control-button ${isMicMuted ? "active" : ""}`}
          onClick={toggleMicrophone}
        >
          {isMicMuted ? "Unmute Mic" : "Mute Mic"}
        </button>

        <button
          className={`call-control-button ${isCameraOff ? "active" : ""}`}
          onClick={toggleCamera}
        >
          {isCameraOff ? "Turn Camera On" : "Turn Camera Off"}
        </button>
      </div>

      <button className="end-call-button" onClick={onEndCall}>
        End Call
      </button>
    </div>
  );
};

export default VideoCall;
