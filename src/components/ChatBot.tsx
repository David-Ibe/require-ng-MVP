import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/Button";
import { 
  MessageCircle, 
  X, 
  Facebook, 
  Send, 
  MessageSquare,
  Phone,
  Mail,
  ExternalLink
} from "lucide-react";

const ChatBot = () => {
  const [isOpen, setIsOpen] = useState(false);

  const chatOptions = [
    {
      id: "messenger",
      name: "Facebook Messenger",
      description: "Chat with us on Facebook Messenger",
      icon: <Facebook className="h-6 w-6" />,
      color: "bg-blue-500 hover:bg-blue-600",
      link: "https://m.me/require.ng",
      external: true
    },
    {
      id: "telegram",
      name: "Telegram",
      description: "Start a conversation on Telegram",
      icon: <Send className="h-6 w-6" />,
      color: "bg-blue-400 hover:bg-blue-500",
      link: "https://t.me/require_ng",
      external: true
    },
    {
      id: "whatsapp",
      name: "WhatsApp",
      description: "Chat with us on WhatsApp",
      icon: <MessageSquare className="h-6 w-6" />,
      color: "bg-green-500 hover:bg-green-600",
      link: "https://wa.me/2348001234567",
      external: true
    },
    {
      id: "direct",
      name: "Chat with Us",
      description: "Start a direct conversation",
      icon: <MessageCircle className="h-6 w-6" />,
      color: "bg-primary hover:bg-primary/90",
      link: "#",
      external: false
    }
  ];

  const handleOptionClick = (option: typeof chatOptions[0]) => {
    if (option.external) {
      window.open(option.link, '_blank', 'noopener,noreferrer');
    } else {
      // For direct chat, you can implement your own chat system
      // For now, we'll show a contact form or redirect to contact page
      window.location.href = '/help';
    }
    setIsOpen(false);
  };

  return (
    <>
      {/* Floating Chat Button */}
      <button
        onClick={() => setIsOpen(true)}
        className="fixed bottom-6 right-6 z-50 bg-primary hover:bg-primary/90 text-white p-4 rounded-full shadow-lg hover:shadow-xl transition-all duration-300 group"
        aria-label="Open chat options"
      >
        <MessageCircle className="h-6 w-6" />
        <div className="absolute -top-2 -right-2 bg-red-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center">
          4
        </div>
        {/* Tooltip */}
        <div className="absolute bottom-full right-0 mb-2 px-3 py-1 bg-gray-900 text-white text-sm rounded-lg opacity-0 group-hover:opacity-100 transition-opacity duration-300 whitespace-nowrap">
          Need help? Chat with us
        </div>
      </button>

      {/* Chat Modal */}
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          {/* Backdrop */}
          <div 
            className="absolute inset-0 bg-black/50 backdrop-blur-sm"
            onClick={() => setIsOpen(false)}
          />
          
          {/* Modal */}
          <Card className="relative w-full max-w-md bg-background shadow-2xl border-0">
            <CardHeader className="pb-4">
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2">
                  <MessageCircle className="h-5 w-5 text-primary" />
                  How can we help you?
                </CardTitle>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setIsOpen(false)}
                  className="h-8 w-8 p-0"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
              <p className="text-sm text-muted-foreground">
                Choose your preferred way to get in touch with our support team
              </p>
            </CardHeader>
            
            <CardContent className="space-y-3">
              {chatOptions.map((option) => (
                <button
                  key={option.id}
                  onClick={() => handleOptionClick(option)}
                  className={`w-full p-4 rounded-lg border border-input hover:border-primary/50 transition-all duration-200 group ${option.color} text-white`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="text-white">
                        {option.icon}
                      </div>
                      <div className="text-left">
                        <div className="font-medium">{option.name}</div>
                        <div className="text-sm opacity-90">{option.description}</div>
                      </div>
                    </div>
                    {option.external && (
                      <ExternalLink className="h-4 w-4 opacity-70 group-hover:opacity-100" />
                    )}
                  </div>
                </button>
              ))}
              
              {/* Additional Contact Info */}
              <div className="mt-6 pt-4 border-t border-border">
                <p className="text-sm text-muted-foreground mb-3 text-center">
                  Or contact us directly:
                </p>
                <div className="grid grid-cols-2 gap-3">
                  <div className="flex items-center gap-2 text-sm">
                    <Phone className="h-4 w-4 text-primary" />
                    <span>+234 800 123 4567</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <Mail className="h-4 w-4 text-primary" />
                    <span>support@require.ng</span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </>
  );
};

export default ChatBot;
