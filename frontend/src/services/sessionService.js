import API from "./api";

export const validateSessionJoin = async (sessionId) => {
    const response = await API.get(`/session/${sessionId}/join`);
    return response.data;
};
