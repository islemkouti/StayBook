import { useState, useRef, useEffect } from 'react';
import {
  MessageCircle,
  X,
  Send,
  Bot,
  User,
  Minimize2,
  Loader2,
  RotateCcw,
  CalendarDays,
  Sparkles,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';

const initialMessages = [
  {
    id: '1',
    role: 'assistant',
    content:
      "Bonjour 👋 Je suis l'assistant intelligent StayEase.\nJe peux t'aider à chercher un hôtel, comparer les hôtels, recommander une chambre, consulter les avis, réserver, annuler, modifier une réservation et gérer tes avis.",
    actions: [
      { label: 'Chercher un hôtel', path: '/search' },
      { label: 'Mes réservations', path: '/dashboard/bookings' },
    ],
  },
];

const quickReplies = [
  'Je veux un hôtel à Tunis pour 2 personnes',
  'Compare les hôtels à Sousse avec piscine',
  'Donne-moi les avis sur Grand Ocean Resort Miami',
  'Comment modifier ma réservation ?',
  'Comment ajouter un avis ?',
  'Quelle est la meilleure chambre à Hammamet pour 3 personnes ?',
];

export default function Chatbot() {
  const navigate = useNavigate();

  const [isOpen, setIsOpen] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [messages, setMessages] = useState(initialMessages);
  const [input, setInput] = useState('');
  const [typing, setTyping] = useState(false);

  const messagesEndRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, typing]);

  const addBotMessage = (content, actions = []) => {
    setMessages((prev) => [
      ...prev,
      {
        id: `${Date.now()}-${Math.random()}`,
        role: 'assistant',
        content,
        actions,
      },
    ]);
  };

  const resetAssistant = () => {
    setMessages(initialMessages);
    setInput('');
  };

  const processMessage = async (rawText, currentMessages) => {
    const history = currentMessages.map((msg) => ({
      role: msg.role,
      content: msg.content,
    }));

    const res = await api.post('/chat', {
      message: rawText,
      history,
    });

    const reply = res.data?.data?.reply;
    const actions = res.data?.data?.actions || [];

    addBotMessage(reply || "Désolé, je n'ai pas pu répondre.", actions);
  };

  const sendMessage = async (text = input) => {
    if (!text.trim()) return;

    const userMsg = {
      id: Date.now().toString(),
      role: 'user',
      content: text.trim(),
    };

    const nextMessages = [...messages, userMsg];

    setMessages(nextMessages);
    setInput('');
    setTyping(true);

    try {
      await processMessage(text.trim(), nextMessages);
    } catch (err) {
      console.error('Chatbot error:', err);

      addBotMessage(
        "Une erreur s'est produite. Vérifie que le serveur backend est lancé, que la clé Gemini est valide et que la route /api/chat fonctionne."
      );
    } finally {
      setTyping(false);
    }
  };

  const handleActionClick = (action) => {
    if (action.path) {
      navigate(action.path);
      return;
    }

    if (action.message) {
      sendMessage(action.message);
    }
  };

  if (!isOpen) {
    return (
      <button
        onClick={() => setIsOpen(true)}
        className="fixed bottom-6 right-6 z-50 p-4 bg-teal-600 text-white rounded-full shadow-lg hover:bg-teal-700 transition-all hover:scale-110"
        aria-label="Open chat"
        type="button"
      >
        <MessageCircle className="w-6 h-6" />
      </button>
    );
  }

  return (
    <div
      className={`fixed bottom-6 right-6 z-50 w-96 max-w-[95vw] bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden ${
        isMinimized ? 'h-14' : 'h-[640px]'
      }`}
    >
      <div className="bg-teal-600 text-white p-4 flex justify-between items-center">
        <div className="flex items-center gap-3">
          <Sparkles className="w-5 h-5" />
          <div>
            <h3 className="font-semibold">StayEase Smart Assistant</h3>
            <p className="text-xs text-teal-100">
              Hotels • Reviews • Booking • Gemini AI
            </p>
          </div>
        </div>

        <div className="flex gap-2">
          <button
            onClick={resetAssistant}
            type="button"
            className="p-1 hover:bg-white/20 rounded transition-colors"
            title="Reset chat"
          >
            <RotateCcw className="w-4 h-4" />
          </button>

          <button
            onClick={() => setIsMinimized(!isMinimized)}
            type="button"
            className="p-1 hover:bg-white/20 rounded transition-colors"
            title="Minimize chat"
          >
            <Minimize2 className="w-5 h-5" />
          </button>

          <button
            onClick={() => setIsOpen(false)}
            type="button"
            className="p-1 hover:bg-white/20 rounded transition-colors"
            title="Close chat"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {!isMinimized && (
        <>
          <div className="h-[470px] overflow-y-auto p-4 bg-slate-50 space-y-4">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${
                  msg.role === 'user' ? 'justify-end' : 'justify-start'
                }`}
              >
                <div
                  className={`flex items-start gap-2 max-w-[90%] ${
                    msg.role === 'user' ? 'flex-row-reverse' : ''
                  }`}
                >
                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
                      msg.role === 'user' ? 'bg-teal-100' : 'bg-slate-200'
                    }`}
                  >
                    {msg.role === 'user' ? (
                      <User className="w-4 h-4 text-teal-700" />
                    ) : (
                      <Bot className="w-4 h-4 text-slate-600" />
                    )}
                  </div>

                  <div className="space-y-2">
                    <div
                      className={`px-4 py-2 rounded-2xl whitespace-pre-line text-sm ${
                        msg.role === 'user'
                          ? 'bg-teal-600 text-white rounded-tr-none'
                          : 'bg-white border border-slate-200 text-slate-700 rounded-tl-none'
                      }`}
                    >
                      {msg.content}
                    </div>

                    {msg.actions?.length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        {msg.actions.map((action, index) => (
                          <button
                            key={`${msg.id}-${index}`}
                            onClick={() => handleActionClick(action)}
                            type="button"
                            className="text-xs px-3 py-1.5 rounded-full bg-teal-50 border border-teal-200 text-teal-700 hover:bg-teal-100 transition-colors"
                          >
                            {action.label}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}

            {typing && (
              <div className="flex justify-start">
                <div className="flex items-start gap-2">
                  <div className="w-8 h-8 rounded-full bg-slate-200 flex items-center justify-center">
                    <Bot className="w-4 h-4 text-slate-600" />
                  </div>

                  <div className="bg-white border border-slate-200 px-4 py-3 rounded-2xl rounded-tl-none">
                    <Loader2 className="w-4 h-4 animate-spin text-slate-500" />
                  </div>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />

            {messages.length === 1 && (
              <div className="flex flex-wrap gap-2 pt-2">
                {quickReplies.map((reply) => (
                  <button
                    key={reply}
                    onClick={() => sendMessage(reply)}
                    type="button"
                    className="text-sm px-3 py-1.5 rounded-full bg-white border border-slate-200 hover:bg-slate-100 transition-colors"
                  >
                    {reply}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="px-4 pt-2 pb-1 bg-white border-t border-slate-200">
            <div className="flex items-center gap-2 text-[11px] text-slate-500">
              <CalendarDays className="w-3.5 h-3.5" />
              <span>Exemple : hôtel à Tunis du 2026-05-10 au 2026-05-14 pour 2 personnes</span>
            </div>
          </div>

          <div className="p-4 bg-white">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendMessage();
              }}
              className="flex gap-2"
            >
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Demande hôtels, avis, réservation, annulation..."
                className="flex-1 border border-slate-200 rounded-full px-4 py-2 text-sm focus:ring-2 focus:ring-teal-500 focus:border-teal-500 outline-none"
              />

              <button
                type="submit"
                disabled={!input.trim() || typing}
                className="p-2.5 bg-teal-600 text-white rounded-full hover:bg-teal-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {typing ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Send className="w-4 h-4" />
                )}
              </button>
            </form>
          </div>
        </>
      )}
    </div>
  );
}