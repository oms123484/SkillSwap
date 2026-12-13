const ICE_SERVERS = {
    iceServers: [
        {
            urls: "stun:stun.l.google.com:19302",
        },
    ],
};

export const createPeerConnection = () => {
    return new RTCPeerConnection(ICE_SERVERS);
};

export const getLocalStream = async () => {
    return await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: true,
    });
};