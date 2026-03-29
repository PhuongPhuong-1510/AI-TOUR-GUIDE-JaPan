import React from 'react';
import ChatPopup from "../../components/ChatPopup";
import chatbotImage from "../../assets/chatbot.png";

interface ChatLauncherProps {
    chatVisible: boolean;
    setChatVisible: (value: boolean) => void;
}

const ChatLauncher: React.FC<ChatLauncherProps> = ({ chatVisible, setChatVisible }) => {
    return (
        <>
            {!chatVisible && (
                <div
                    className="fixed bottom-6 right-6 w-32 h-32 cursor-pointer z-50 animate-bounce-slow"
                    onClick={() => setChatVisible(true)}
                >
                    <img src={chatbotImage} alt="Chatbot" className="w-full h-full object-contain" />
                </div>
            )}
            {chatVisible && <ChatPopup onClose={() => setChatVisible(false)} />}
        </>
    );
};

export default ChatLauncher;
