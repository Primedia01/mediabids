import { useState, useEffect, useRef } from "react";
import { Mic, MicOff, Loader2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { apiRequest } from "@/lib/queryClient";
import { AuctionWithInventory } from "@shared/schema";
import { useLocation } from "wouter";

interface Message {
  type: 'user' | 'assistant';
  text: string;
  timestamp: Date;
}

export function VoiceAssistant() {
  const [isOpen, setIsOpen] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [transcript, setTranscript] = useState("");
  const [suggestions, setSuggestions] = useState<AuctionWithInventory[]>([]);
  const recognitionRef = useRef<any>(null);
  const [, setLocation] = useLocation();

  useEffect(() => {
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
      const SpeechRecognition = (window as any).webkitSpeechRecognition || (window as any).SpeechRecognition;
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = false;
      recognitionRef.current.interimResults = false;
      recognitionRef.current.lang = 'en-ZA';

      recognitionRef.current.onresult = (event: any) => {
        const transcriptText = event.results[0][0].transcript;
        setTranscript(transcriptText);
        handleQuery(transcriptText);
      };

      recognitionRef.current.onerror = (event: any) => {
        console.error('Speech recognition error:', event.error);
        setIsListening(false);
      };

      recognitionRef.current.onend = () => {
        setIsListening(false);
      };
    }

    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
    };
  }, []);

  const startListening = () => {
    if (recognitionRef.current) {
      setTranscript("");
      setIsListening(true);
      recognitionRef.current.start();
    } else {
      alert("Speech recognition is not supported in your browser. Please try Chrome or Edge.");
    }
  };

  const stopListening = () => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListening(false);
    }
  };

  const handleQuery = async (query: string) => {
    if (!query.trim()) return;

    const userMessage: Message = {
      type: 'user',
      text: query,
      timestamp: new Date(),
    };
    setMessages(prev => [...prev, userMessage]);
    setIsProcessing(true);

    try {
      const response = await apiRequest('POST', '/api/voice-assistant', { query });
      const data: { answer: string; suggestions: AuctionWithInventory[] } = await response.json();

      const assistantMessage: Message = {
        type: 'assistant',
        text: data.answer,
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, assistantMessage]);
      setSuggestions(data.suggestions);

      // Speak the response
      speakText(data.answer);
    } catch (error) {
      console.error('Error querying assistant:', error);
      const errorMessage: Message = {
        type: 'assistant',
        text: "I'm sorry, I encountered an error processing your request.",
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsProcessing(false);
    }
  };

  const speakText = (text: string) => {
    if ('speechSynthesis' in window) {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'en-ZA';
      utterance.rate = 1.0;
      utterance.pitch = 1.0;
      window.speechSynthesis.speak(utterance);
    }
  };

  const toggleMic = () => {
    if (isListening) {
      stopListening();
    } else {
      if (!isOpen) {
        setIsOpen(true);
      }
      startListening();
    }
  };

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString('en-ZA', { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <>
      {isOpen && (
        <Card className="fixed bottom-24 right-6 w-96 max-w-[calc(100vw-3rem)] shadow-2xl z-40 bg-white dark:bg-gray-900 border-2 border-primary/20" data-testid="chat-bubble">
          <div className="p-4 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center bg-primary/5">
            <h3 className="font-semibold text-lg" data-testid="text-assistant-title">Bidding Assistant</h3>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setIsOpen(false)}
              data-testid="button-close-assistant"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>

          <ScrollArea className="h-96 p-4">
            {messages.length === 0 ? (
              <div className="text-center text-gray-500 dark:text-gray-400 mt-8" data-testid="text-empty-state">
                <Mic className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>Click the mic button to ask about available auctions</p>
                <p className="text-sm mt-2">Try: "Show me auctions under R10,000 in Johannesburg"</p>
              </div>
            ) : (
              <div className="space-y-4">
                {messages.map((message, index) => (
                  <div
                    key={index}
                    className={`flex ${message.type === 'user' ? 'justify-end' : 'justify-start'}`}
                    data-testid={`message-${message.type}-${index}`}
                  >
                    <div
                      className={`max-w-[85%] rounded-lg p-3 ${
                        message.type === 'user'
                          ? 'bg-primary text-primary-foreground'
                          : 'bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-gray-100'
                      }`}
                    >
                      <p className="text-sm whitespace-pre-wrap">{message.text}</p>
                      <p className="text-xs opacity-70 mt-1">{formatTime(message.timestamp)}</p>
                    </div>
                  </div>
                ))}
                {isProcessing && (
                  <div className="flex justify-start" data-testid="loader-processing">
                    <div className="bg-gray-100 dark:bg-gray-800 rounded-lg p-3">
                      <Loader2 className="h-5 w-5 animate-spin text-primary" />
                    </div>
                  </div>
                )}
              </div>
            )}

            {suggestions.length > 0 && (
              <div className="mt-6 space-y-2" data-testid="suggestions-list">
                <p className="text-sm font-semibold text-gray-700 dark:text-gray-300">Suggested Auctions:</p>
                {suggestions.map((auction) => (
                  <Card
                    key={auction.id}
                    className="p-3 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
                    onClick={() => setLocation(`/auctions`)}
                    data-testid={`suggestion-${auction.id}`}
                  >
                    <h4 className="font-semibold text-sm">{auction.inventory.title}</h4>
                    <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
                      {auction.inventory.town}, {auction.inventory.province}
                    </p>
                    <p className="text-xs text-primary font-semibold mt-1">
                      Current: R{auction.currentHighestBid || auction.inventory.reservePrice}
                    </p>
                  </Card>
                ))}
              </div>
            )}
          </ScrollArea>

          {transcript && (
            <div className="p-2 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800">
              <p className="text-xs text-gray-600 dark:text-gray-400" data-testid="text-transcript">
                Listening: {transcript}
              </p>
            </div>
          )}
        </Card>
      )}

      <Button
        onClick={toggleMic}
        className={`fixed bottom-6 right-6 h-16 w-16 rounded-full shadow-2xl z-50 transition-all ${
          isListening ? 'animate-pulse bg-red-500 hover:bg-red-600' : 'bg-primary hover:bg-primary/90'
        }`}
        data-testid="button-mic"
      >
        {isListening ? (
          <MicOff className="h-6 w-6 text-white" />
        ) : (
          <Mic className="h-6 w-6 text-white" />
        )}
      </Button>
    </>
  );
}
