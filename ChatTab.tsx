import React, { useState, useRef, useEffect, useCallback } from 'react';
import { ChatMessage } from '../types';
import { sendChatMessage } from '../services/geminiService';

declare global {
  interface Window {
    webkitSpeechRecognition: any;
  }
}

const ChatTab: React.FC = () => {
  const [messages, setMessages] = useState<ChatMessage[]>([
    { type: 'ai', text: '😺 Chào bạn! Gõ, nói hoặc gửi ảnh bài toán nhé!' },
  ]);
  const [inputMessage, setInputMessage] = useState<string>('');
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(null);
  const [isSending, setIsSending] = useState<boolean>(false);
  const chatBoxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (chatBoxRef.current) {
      chatBoxRef.current.scrollTop = chatBoxRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSendMessage = useCallback(async () => {
    if (!inputMessage.trim() && !selectedImage) return;

    setIsSending(true);

    const userMessage: ChatMessage = {
      type: 'user',
      text: inputMessage.trim(),
      image: imagePreviewUrl || undefined,
    };
    setMessages((prev) => [...prev, userMessage]);

    setInputMessage('');
    setSelectedImage(null);
    setImagePreviewUrl(null);

    // Add a typing indicator
    const typingMessage: ChatMessage = { type: 'ai', isBotTyping: true };
    setMessages((prev) => [...prev, typingMessage]);

    let base64Image: string | undefined;
    if (selectedImage) {
      const reader = new FileReader();
      reader.readAsDataURL(selectedImage);
      reader.onloadend = async () => {
        base64Image = (reader.result as string).split(',')[1];
        await fetchAndDisplayResponse(userMessage.text || '', base64Image);
      };
      reader.onerror = (error) => {
        console.error("Error reading file:", error);
        setMessages((prev) => prev.slice(0, -1).concat({ type: 'error', text: 'Lỗi đọc hình ảnh.' }));
        setIsSending(false);
      };
    } else {
      await fetchAndDisplayResponse(userMessage.text || '', undefined);
    }
  }, [inputMessage, selectedImage, imagePreviewUrl]);

  const fetchAndDisplayResponse = async (textPrompt: string, base64Image?: string) => {
    try {
      const { message: aiResponse, groundingUrls } = await sendChatMessage(textPrompt, base64Image);

      setMessages((prev) => {
        const updatedMessages = prev.slice(0, -1); // Remove typing indicator
        if (aiResponse.type === 'error') {
          return [...updatedMessages, aiResponse];
        }
        let aiText = aiResponse.text || '';
        if (groundingUrls && groundingUrls.length > 0) {
          aiText += `\n\nNguồn tham khảo:\n${groundingUrls.map(url => `- ${url}`).join('\n')}`;
        }
        return [...updatedMessages, { ...aiResponse, text: aiText }];
      });
    } catch (error) {
      console.error('Error in chat:', error);
      setMessages((prev) => prev.slice(0, -1).concat({ type: 'error', text: `Lỗi: ${error instanceof Error ? error.message : 'Đã xảy ra lỗi không xác định.'}` }));
    } finally {
      setIsSending(false);
    }
  };

  const startMic = useCallback(() => {
    if (!('webkitSpeechRecognition' in window)) {
      alert('Trình duyệt của bạn không hỗ trợ tính năng nhận diện giọng nói. Vui lòng sử dụng Chrome hoặc trình duyệt khác hỗ trợ.');
      return;
    }
    const recognition = new window.webkitSpeechRecognition();
    recognition.lang = 'vi-VN';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript;
      setInputMessage(transcript);
    };

    recognition.onerror = (event: any) => {
      console.error('Speech recognition error:', event.error);
      setMessages((prev) => [...prev, { type: 'error', text: 'Lỗi nhận diện giọng nói. Vui lòng thử lại.' }]);
    };

    recognition.onend = () => {
      console.log('Speech recognition ended.');
    };

    recognition.start();
  }, []);

  const handleImageChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files && event.target.files[0]) {
      const file = event.target.files[0];
      setSelectedImage(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreviewUrl(reader.result as string);
      };
      reader.readAsDataURL(file);
    } else {
      setSelectedImage(null);
      setImagePreviewUrl(null);
    }
  };

  return (
    <div className="mt-[70px] bg-[#141c2f] rounded-2xl p-4 shadow-lg flex flex-col h-[calc(100vh-160px)]"> {/* Adjust margin-top to clear fixed header */}
      <h3 className="text-xl font-bold mb-4">💬 Chat với Mèo AI</h3>

      <div
        ref={chatBoxRef}
        className="flex-grow bg-[#0f1630] rounded-xl p-3 mb-3 overflow-y-auto custom-scrollbar flex flex-col"
      >
        {messages.map((msg, index) => (
          <div key={index} className={`mb-2 text-sm ${
            msg.type === 'user' ? 'text-[#ffd86b] self-end' : (msg.type === 'ai' ? 'text-[#9ad0ff] self-start' : 'text-red-400 self-start')
          } max-w-[85%] break-words`}>
            {msg.type === 'user' ? '👧 ' : (msg.type === 'ai' ? '😺 ' : '⚠️ ')}
            {msg.isBotTyping ? (
              <span className="typing-dots">
                <span>.</span><span>.</span><span>.</span>
              </span>
            ) : (
              msg.text
            )}
            {msg.image && (
              <img
                src={msg.image}
                alt="Uploaded"
                className="mt-2 rounded-lg max-w-full h-auto"
              />
            )}
          </div>
        ))}
        {isSending && !messages.some(msg => msg.isBotTyping) && (
             <div className="mb-2 text-sm text-[#9ad0ff] self-start">
               <span className="typing-dots">
                 <span>.</span><span>.</span><span>.</span>
               </span>
             </div>
           )}
      </div>

      {imagePreviewUrl && (
        <div className="relative mb-2">
          <img src={imagePreviewUrl} alt="Preview" className="max-h-32 rounded-lg mx-auto" />
          <button
            onClick={() => { setSelectedImage(null); setImagePreviewUrl(null); }}
            className="absolute top-1 right-1 bg-red-500 text-white rounded-full p-1 text-xs"
          >
            X
          </button>
        </div>
      )}

      <div className="flex flex-col gap-2">
        <input
          id="chatInput"
          type="text"
          value={inputMessage}
          onChange={(e) => setInputMessage(e.target.value)}
          onKeyPress={(e) => {
            if (e.key === 'Enter' && !isSending) {
              handleSendMessage();
            }
          }}
          placeholder="Nhập câu hỏi Toán 8..."
          className="w-full p-3 border-none rounded-xl mt-1 bg-[#0f1630] text-[#eef1ff] placeholder-[#9aa4bf] focus:outline-none focus:ring-2 focus:ring-[#6f5cff]"
          disabled={isSending}
        />
        <div className="flex gap-2">
          <button
            onClick={startMic}
            className="flex-1 bg-[#1f2a4a] text-white py-2 px-3 rounded-xl font-semibold hover:bg-[#2a375a] transition duration-200 flex items-center justify-center disabled:opacity-50"
            disabled={isSending}
          >
            🎤 Nói
          </button>
          <label htmlFor="file-upload" className="flex-1 bg-[#1f2a4a] text-white py-2 px-3 rounded-xl font-semibold hover:bg-[#2a375a] transition duration-200 flex items-center justify-center cursor-pointer disabled:opacity-50">
            📸 Ảnh
            <input
              id="file-upload"
              type="file"
              accept="image/*"
              onChange={handleImageChange}
              className="hidden"
              disabled={isSending}
            />
          </label>
          <button
            onClick={handleSendMessage}
            className="flex-1 bg-[#6f5cff] text-white py-2 px-3 rounded-xl font-semibold hover:bg-[#8b6cff] transition duration-200 disabled:opacity-50"
            disabled={isSending}
          >
            Gửi
          </button>
        </div>
      </div>
      <style jsx>{`
        @keyframes blink {
          0%, 100% { opacity: 0.2; }
          20% { opacity: 1; }
        }
        .typing-dots span {
          animation: blink 1.4s infinite;
        }
        .typing-dots span:nth-child(2) {
          animation-delay: 0.2s;
        }
        .typing-dots span:nth-child(3) {
          animation-delay: 0.4s;
        }
      `}</style>
    </div>
  );
};

export default ChatTab;