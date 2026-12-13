import API from "./api";

export const sendMessage = async (receiverId, content) => {
    const response = await API.post("/messages/send", {
        receiverId,
        content,
    });

    return response.data;
};


export const getConversation = async (userId, page = 1, limit = 30) => {
    const response = await API.get(
        `/messages/${userId}?page=${page}&limit=${limit}`
    );

    return response.data;
};


export const markMessagesAsRead = async (userId) => {
    const response = await API.put(`/messages/${userId}/read`);

    return response.data;
};


export const getInbox = async () => {
    const response = await API.get("/messages/inbox");

    return response.data;
};