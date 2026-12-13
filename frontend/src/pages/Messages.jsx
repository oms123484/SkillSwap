import { useCallback, useEffect, useRef, useState } from "react";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import {
  sendMessage,
  getConversation,
  markMessagesAsRead,
  getInbox,
} from "../services/messageService";
import useSocket from "../hooks/useSocket";
import "../styles/Messages.css";
import socket from "../services/socket";
import VideoCall from "../components/VideoCall";
import { createPeerConnection, getLocalStream } from "../services/webrtc";

const Messages = () => {
  const { userId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const sessionId = location.state?.sessionId;

  const currentUser = JSON.parse(localStorage.getItem("user") || "null");

  const [messages, setMessages] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [hasMoreMessages, setHasMoreMessages] = useState(false);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [conversations, setConversations] = useState([]);
  const [content, setContent] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  const [onlineUsers, setOnlineUsers] = useState([]);

  // Incoming call state
  const [incomingCall, setIncomingCall] = useState(null);
  const [callNotice, setCallNotice] = useState("");

  // WebRTC state
  const [isInCall, setIsInCall] = useState(false);
  const [localStream, setLocalStream] = useState(null);
  const [remoteStream, setRemoteStream] = useState(null);

  const peerConnectionRef = useRef(null);
  const localStreamRef = useRef(null);
  const activeCallUserIdRef = useRef(null);
  const activeSessionIdRef = useRef(null);
  const iceCandidatesQueueRef = useRef([]);

  // Typing state
  const [isOtherTyping, setIsOtherTyping] = useState(false);
  const typingTimeoutRef = useRef(null);

  // Fetch inbox
  const fetchInbox = useCallback(async () => {
    try {
      const response = await getInbox();
      setConversations(response.conversations || []);
    } catch (error) {
      console.error("Failed to fetch inbox:", error);
    }
  }, []);

  // Handle incoming real-time messages
  const handleNewMessage = useCallback(
    (message) => {
      fetchInbox();

      const senderId = message.sender?._id?.toString();

      if (senderId === userId) {
        setMessages((prev) => [...prev, message]);
        markMessagesAsRead(userId).catch(console.error);
      }
    },
    [userId, fetchInbox],
  );

  // Receive initial online users
  const handleOnlineUsers = useCallback((users) => {
    setOnlineUsers(users);
  }, []);

  // Handle online/offline changes
  const handleUserStatusChanged = useCallback(
    ({ userId: changedUserId, isOnline }) => {
      setOnlineUsers((prev) => {
        if (isOnline) {
          return prev.includes(changedUserId) ? prev : [...prev, changedUserId];
        }

        return prev.filter((id) => id !== changedUserId);
      });
    },
    [],
  );

  // Handle typing status
  const handleUserTyping = useCallback(
    ({ userId: typingUserId, isTyping }) => {
      if (typingUserId === userId) {
        setIsOtherTyping(isTyping);
      }
    },
    [userId],
  );

  // Handle message delivery status
  const handleMessageStatusUpdated = useCallback(({ messageId, status }) => {
    setMessages((prev) =>
      prev.map((message) =>
        message._id === messageId ? { ...message, status } : message,
      ),
    );
  }, []);

  // Clean up WebRTC resources
  const cleanupCall = () => {
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => {
        track.stop();
      });
    }

    if (peerConnectionRef.current) {
      peerConnectionRef.current.ontrack = null;
      peerConnectionRef.current.onicecandidate = null;
      peerConnectionRef.current.close();
    }

    peerConnectionRef.current = null;
    localStreamRef.current = null;
    activeCallUserIdRef.current = null;
    activeSessionIdRef.current = null;
    iceCandidatesQueueRef.current = [];

    setLocalStream(null);
    setRemoteStream(null);
    setIsInCall(false);
    setIncomingCall(null);
  };

  // Automatically clean up resources when leaving Messages
  useEffect(() => {
    return () => {
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }

      // Notify the other participant if a call is active
      if (
        peerConnectionRef.current &&
        activeCallUserIdRef.current &&
        activeSessionIdRef.current
      ) {
        socket.emit("end_call", {
          targetUserId: activeCallUserIdRef.current,
          sessionId: activeSessionIdRef.current,
        });
      }

      // Stop camera and microphone
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach((track) => {
          track.stop();
        });
      }

      // Close peer connection
      if (peerConnectionRef.current) {
        peerConnectionRef.current.close();
      }

      peerConnectionRef.current = null;
      localStreamRef.current = null;
      activeCallUserIdRef.current = null;
      activeSessionIdRef.current = null;
      iceCandidatesQueueRef.current = [];
    };
  }, []);

  // Listen for video call events
  useEffect(() => {
    const handleIncomingCall = ({ callerId, offer, sessionId }) => {
      activeCallUserIdRef.current = callerId;
      activeSessionIdRef.current = sessionId;

      setIncomingCall({ callerId, offer, sessionId });
      setCallNotice("");
    };

    const handleCallUnavailable = () => {
      cleanupCall();
      setCallNotice("User is currently unavailable.");
    };

    const handleCallError = ({ message }) => {
      cleanupCall();
      setCallNotice(message || "Unable to start video call.");
    };

    const handleCallRejected = () => {
      cleanupCall();
      setCallNotice("Your call was rejected.");
    };

    const handleCallEnded = () => {
      cleanupCall();
      setCallNotice("The other participant ended the call.");
    };

    const handleCallAnswered = async ({
      answer,
      sessionId: answeredSessionId,
    }) => {
      try {
        if (answeredSessionId !== activeSessionIdRef.current) return;

        const peerConnection = peerConnectionRef.current;
        if (!peerConnection) return;

        await peerConnection.setRemoteDescription(
          new RTCSessionDescription(answer),
        );

        for (const candidate of iceCandidatesQueueRef.current) {
          await peerConnection.addIceCandidate(new RTCIceCandidate(candidate));
        }

        iceCandidatesQueueRef.current = [];

        setCallNotice("");
        setIsInCall(true);
      } catch (error) {
        console.error("Failed to process call answer:", error);
      }
    };

    const handleIceCandidate = async ({
      candidate,
      sessionId: candidateSessionId,
    }) => {
      try {
        if (candidateSessionId !== activeSessionIdRef.current) return;

        const peerConnection = peerConnectionRef.current;

        if (!peerConnection) {
          iceCandidatesQueueRef.current.push(candidate);
          return;
        }

        if (peerConnection.remoteDescription) {
          await peerConnection.addIceCandidate(new RTCIceCandidate(candidate));
        } else {
          iceCandidatesQueueRef.current.push(candidate);
        }
      } catch (error) {
        console.error("Failed to add ICE candidate:", error);
      }
    };

    socket.on("incoming_call", handleIncomingCall);
    socket.on("call_unavailable", handleCallUnavailable);
    socket.on("call_error", handleCallError);
    socket.on("call_rejected", handleCallRejected);
    socket.on("call_ended", handleCallEnded);
    socket.on("call_answered", handleCallAnswered);
    socket.on("ice_candidate", handleIceCandidate);

    return () => {
      socket.off("incoming_call", handleIncomingCall);
      socket.off("call_unavailable", handleCallUnavailable);
      socket.off("call_error", handleCallError);
      socket.off("call_rejected", handleCallRejected);
      socket.off("call_ended", handleCallEnded);
      socket.off("call_answered", handleCallAnswered);
      socket.off("ice_candidate", handleIceCandidate);
    };
  }, []);

  // Handle typing input
  const handleTypingChange = (e) => {
    const value = e.target.value;
    setContent(value);

    if (!userId) return;

    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    if (!value.trim()) {
      socket.emit("typing", {
        receiverId: userId,
        isTyping: false,
      });
      return;
    }

    socket.emit("typing", {
      receiverId: userId,
      isTyping: true,
    });

    typingTimeoutRef.current = setTimeout(() => {
      socket.emit("typing", {
        receiverId: userId,
        isTyping: false,
      });
    }, 1200);
  };

  // Accept incoming video call
  const acceptVideoCall = async () => {
    try {
      if (!incomingCall) return;

      const stream = await getLocalStream();

      localStreamRef.current = stream;
      setLocalStream(stream);

      activeCallUserIdRef.current = incomingCall.callerId;
      activeSessionIdRef.current = incomingCall.sessionId;

      const peerConnection = createPeerConnection();
      peerConnectionRef.current = peerConnection;

      stream.getTracks().forEach((track) => {
        peerConnection.addTrack(track, stream);
      });

      peerConnection.ontrack = (event) => {
        setRemoteStream(event.streams[0]);
      };

      peerConnection.onicecandidate = (event) => {
        if (event.candidate) {
          socket.emit("ice_candidate", {
            targetUserId: incomingCall.callerId,
            candidate: event.candidate,
            sessionId: incomingCall.sessionId,
          });
        }
      };

      await peerConnection.setRemoteDescription(
        new RTCSessionDescription(incomingCall.offer),
      );

      for (const candidate of iceCandidatesQueueRef.current) {
        await peerConnection.addIceCandidate(new RTCIceCandidate(candidate));
      }

      iceCandidatesQueueRef.current = [];

      const answer = await peerConnection.createAnswer();
      await peerConnection.setLocalDescription(answer);

      socket.emit("answer_call", {
        callerId: incomingCall.callerId,
        answer,
        sessionId: incomingCall.sessionId,
      });

      setIncomingCall(null);
      setIsInCall(true);
      setCallNotice("Connecting video call...");
    } catch (error) {
      console.error("Failed to accept video call:", error);
      cleanupCall();
      setCallNotice(
        "Unable to accept the call. Check camera and microphone permissions.",
      );
    }
  };

  // End video call
  const endVideoCall = () => {
    const targetUserId = activeCallUserIdRef.current;
    const currentSessionId = activeSessionIdRef.current;

    if (targetUserId) {
      socket.emit("end_call", {
        targetUserId,
        sessionId: currentSessionId,
      });
    }

    cleanupCall();
    setCallNotice("Call ended.");
  };

  // Start video call
  const startVideoCall = async () => {
    try {
      if (!userId) return;

      if (!sessionId) {
        setCallNotice("Please join a scheduled session first.");
        return;
      }

      if (!onlineUsers.includes(userId)) {
        setCallNotice("User is currently offline.");
        return;
      }

      const stream = await getLocalStream();

      localStreamRef.current = stream;
      setLocalStream(stream);

      activeCallUserIdRef.current = userId;
      activeSessionIdRef.current = sessionId;

      const peerConnection = createPeerConnection();
      peerConnectionRef.current = peerConnection;

      stream.getTracks().forEach((track) => {
        peerConnection.addTrack(track, stream);
      });

      peerConnection.ontrack = (event) => {
        setRemoteStream(event.streams[0]);
      };

      peerConnection.onicecandidate = (event) => {
        if (event.candidate) {
          socket.emit("ice_candidate", {
            targetUserId: userId,
            candidate: event.candidate,
            sessionId,
          });
        }
      };

      const offer = await peerConnection.createOffer();
      await peerConnection.setLocalDescription(offer);

      socket.emit("call_user", {
        receiverId: userId,
        offer,
        sessionId,
      });

      setCallNotice("Calling...");
    } catch (error) {
      console.error("VIDEO CALL ERROR:", error);
      cleanupCall();
      setCallNotice(error.message || "Unable to start video call.");
    }
  };

  // Connect existing Socket.IO listeners
  useSocket(
    handleNewMessage,
    handleOnlineUsers,
    handleUserStatusChanged,
    handleUserTyping,
    handleMessageStatusUpdated,
  );

  // Load inbox or conversation
  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        setError("");

        if (userId) {
          setMessages([]);

          const response = await getConversation(userId, 1, 30);

          setMessages(response.messages || []);
          setCurrentPage(response.currentPage || 1);
          setHasMoreMessages(response.hasMore || false);

          await markMessagesAsRead(userId);
        } else {
          await fetchInbox();
        }
      } catch (error) {
        console.error("Failed to load messages:", error);
        setError(error.response?.data?.message || "Unable to load messages.");
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [userId, fetchInbox]);

  // Load older conversation messages
  const loadOlderMessages = async () => {
    if (!userId || loadingOlder || !hasMoreMessages) return;

    try {
      setLoadingOlder(true);

      const nextPage = currentPage + 1;
      const response = await getConversation(userId, nextPage, 30);

      setMessages((prev) => [...(response.messages || []), ...prev]);

      setCurrentPage(response.currentPage || nextPage);
      setHasMoreMessages(response.hasMore || false);
    } catch (error) {
      console.error("Failed to load older messages:", error);
    } finally {
      setLoadingOlder(false);
    }
  };

  // Send message
  const handleSendMessage = async (e) => {
    e.preventDefault();

    if (!content.trim() || sending) return;

    try {
      setSending(true);

      const response = await sendMessage(userId, content.trim());

      setMessages((prev) => [...prev, response.data]);
      setContent("");

      fetchInbox();
    } catch (error) {
      console.error("Failed to send message:", error);
      alert(error.response?.data?.message || "Failed to send message.");
    } finally {
      setSending(false);
    }
  };

  // Socket connection diagnostics
  useEffect(() => {
    const handleConnectError = (error) => {
      console.error("SOCKET CONNECTION ERROR:", error.message);
    };

    socket.on("connect_error", handleConnectError);

    return () => {
      socket.off("connect_error", handleConnectError);
    };
  }, []);

  if (loading) return <p>Loading messages...</p>;
  if (error) return <p>{error}</p>;

  // Inbox view
  if (!userId) {
    return (
      <div className="messages-page">
        <button
          className="back-inbox-button"
          onClick={() => navigate("/dashboard")}
        >
          ← Back to Dashboard
        </button>

        <h1>Messages</h1>

        <div className="inbox-container">
          {conversations.length === 0 ? (
            <p className="empty-inbox">No conversations yet.</p>
          ) : (
            conversations.map((conversation) => {
              const person = conversation.user;

              return (
                <div
                  key={person._id}
                  className="inbox-item"
                  onClick={() => navigate(`/messages/${person._id}`)}
                >
                  <div className="inbox-avatar">
                    {person.name?.charAt(0).toUpperCase()}

                    {onlineUsers.includes(person._id.toString()) && (
                      <span className="online-indicator"></span>
                    )}
                  </div>

                  <div className="inbox-details">
                    <h3>{person.name}</h3>
                    <p>{conversation.lastMessage?.content}</p>
                  </div>

                  <div className="inbox-meta">
                    {conversation.unreadCount > 0 && (
                      <span className="unread-count">
                        {conversation.unreadCount}
                      </span>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    );
  }

  // Individual conversation view
  return (
    <div className="messages-page">
      <button
        className="back-inbox-button"
        onClick={() => navigate("/dashboard")}
      >
        ← Back to Dashboard
      </button>

      <h1>Messages</h1>

      <button
        className="back-inbox-button"
        onClick={() => navigate("/messages")}
      >
        ← Back to Inbox
      </button>

      <button className="video-call-button" onClick={startVideoCall}>
        {sessionId ? "Join Scheduled Video Session" : "Start Video Call"}
      </button>

      {callNotice && <p className="call-notice">{callNotice}</p>}

      {isInCall && (
        <VideoCall
          localStream={localStream}
          remoteStream={remoteStream}
          onEndCall={endVideoCall}
        />
      )}

      {incomingCall && (
        <div className="incoming-call-notice">
          <p>Incoming video call!</p>

          <div className="incoming-call-actions">
            <button onClick={acceptVideoCall}>Accept</button>

            <button
              onClick={() => {
                socket.emit("reject_call", {
                  callerId: incomingCall.callerId,
                  sessionId: incomingCall.sessionId,
                });

                setIncomingCall(null);
                activeCallUserIdRef.current = null;
                activeSessionIdRef.current = null;
              }}
            >
              Reject
            </button>
          </div>
        </div>
      )}

      <div className="chat-container">
        <div className="chat-messages">
          {hasMoreMessages && (
            <button
              className="back-inbox-button"
              onClick={loadOlderMessages}
              disabled={loadingOlder}
            >
              {loadingOlder ? "Loading..." : "Load older messages"}
            </button>
          )}
          {messages.length === 0 ? (
            <p>No messages yet. Start the conversation!</p>
          ) : (
            messages.map((message) => {
              const isMine =
                message.sender?._id?.toString() === currentUser?.id?.toString();

              return (
                <div
                  key={message._id}
                  className={`message-bubble ${isMine ? "sent" : "received"}`}
                >
                  <p>{message.content}</p>

                  <div className="message-meta">
                    <small>
                      {new Date(message.createdAt).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </small>

                    {isMine && (
                      <span className={`message-status ${message.status}`}>
                        {message.status === "sent" ? "✓" : "✓✓"}
                      </span>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {isOtherTyping && <p className="typing-indicator">Typing...</p>}

        <form className="chat-input-form" onSubmit={handleSendMessage}>
          <input
            type="text"
            placeholder="Type your message..."
            value={content}
            onChange={handleTypingChange}
          />

          <button type="submit" disabled={sending}>
            {sending ? "Sending..." : "Send"}
          </button>
        </form>
      </div>
    </div>
  );
};

export default Messages;
