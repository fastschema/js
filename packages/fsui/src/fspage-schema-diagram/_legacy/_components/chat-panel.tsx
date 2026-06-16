import {
  Send,
  Sparkles,
  AlertCircle,
  CheckCircle2,
  Edit3,
  MessageSquare,
} from "lucide-react";
import { useState, useRef, useEffect } from "react";

import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

import type { ChatMessage, SchemaFile } from "../schema";
import type React from "react";

interface ChatPanelProps {
  messages: ChatMessage[];
  onSendMessage: (message: string) => void;
  onAction: (action: string) => void;
  isLoading: boolean;
  schemas: SchemaFile[];
}

const DEMO_PROMPT =
  "Create a database schema for a blogging platform with users, posts, comments, and categories.";

export const ChatPanel: React.FC<ChatPanelProps> = ({
  messages,
  onSendMessage,
  onAction,
  isLoading,
}) => {
  const [input, setInput] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (input.trim() && !isLoading) {
      onSendMessage(input.trim());
      setInput("");
    }
  };

  const handleDemoClick = () => {
    if (!isLoading) {
      onSendMessage(DEMO_PROMPT);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  const renderMessage = (message: ChatMessage) => {
    const isUser = message.role === "user";
    const isError = message.type === "error";
    const isSuccess = message.type === "success";

    return (
      <div
        key={message.id}
        className={cn(
          "animate-slide-up mb-4",
          isUser ? "flex justify-end" : "flex justify-start",
        )}
      >
        <div
          className={cn(
            "max-w-[90%] rounded-lg p-4",
            isUser && "bg-primary text-primary-foreground",
            !isUser && !isError && !isSuccess && "bg-muted",
            isError && "bg-destructive/10 border-destructive/20 border",
            isSuccess && "bg-success/10 border-success/20 border",
          )}
        >
          {isError && (
            <div className="text-destructive mb-2 flex items-center gap-2">
              <AlertCircle className="h-4 w-4" />
              <span className="text-sm font-medium">Validation Error</span>
            </div>
          )}
          {isSuccess && (
            <div className="text-success mb-2 flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4" />
              <span className="text-sm font-medium">Success</span>
            </div>
          )}
          <div
            className={cn(
              "text-sm whitespace-pre-wrap",
              isError && "text-destructive",
              isSuccess && "text-success",
            )}
          >
            {message.content}
          </div>
          {message.actions && message.actions.length > 0 && (
            <div className="border-border/50 mt-3 flex flex-wrap gap-2 border-t pt-3">
              {message.actions.map((action) => (
                <Button
                  key={action.id}
                  size="sm"
                  variant={
                    action.variant === "primary"
                      ? "default"
                      : action.variant === "secondary"
                        ? "secondary"
                        : "ghost"
                  }
                  onClick={() => onAction(action.action)}
                  disabled={isLoading}
                  className="text-xs"
                >
                  {action.action === "edit" && (
                    <Edit3 className="mr-1 h-3 w-3" />
                  )}
                  {action.action === "refine" && (
                    <MessageSquare className="mr-1 h-3 w-3" />
                  )}
                  {action.label}
                </Button>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="bg-background border-border flex h-full flex-col border-r">
      {/* Header */}
      <div className="border-border flex items-center justify-between border-b p-4">
        <div className="flex items-center gap-2">
          <Sparkles className="text-info h-5 w-5" />
          <h2 className="text-foreground font-semibold">Schema Agent</h2>
        </div>
        <Button
          size="sm"
          variant="outline"
          onClick={handleDemoClick}
          disabled={isLoading}
          className="text-xs"
        >
          Run Demo
        </Button>
      </div>

      {/* Messages */}
      <ScrollArea
        className="flex-1 p-4"
        ref={scrollRef}
      >
        {messages.length === 0 ? (
          <div className="text-muted-foreground flex h-full flex-col items-center justify-center text-center">
            <Sparkles className="mb-4 h-12 w-12 opacity-50" />
            <h3 className="mb-2 font-medium">DB Schema Agent</h3>
            <p className="max-w-[250px] text-sm">
              Describe your database schema in natural language and I&apos;ll
              generate the JSON schema for you.
            </p>
            <Button
              variant="outline"
              size="sm"
              className="mt-4"
              onClick={handleDemoClick}
              disabled={isLoading}
            >
              Try Demo Prompt
            </Button>
          </div>
        ) : (
          messages.map(renderMessage)
        )}
        {isLoading && (
          <div className="animate-fade-in mb-4 flex justify-start">
            <div className="bg-muted max-w-[90%] rounded-lg p-4">
              <div className="flex items-center gap-2">
                <div className="flex gap-1">
                  <span
                    className="bg-muted-foreground/50 h-2 w-2 animate-bounce rounded-full"
                    style={{ animationDelay: "0ms" }}
                  />
                  <span
                    className="bg-muted-foreground/50 h-2 w-2 animate-bounce rounded-full"
                    style={{ animationDelay: "150ms" }}
                  />
                  <span
                    className="bg-muted-foreground/50 h-2 w-2 animate-bounce rounded-full"
                    style={{ animationDelay: "300ms" }}
                  />
                </div>
                <span className="text-muted-foreground text-sm">
                  Generating schema...
                </span>
              </div>
            </div>
          </div>
        )}
      </ScrollArea>

      {/* Input */}
      <form
        onSubmit={handleSubmit}
        className="border-border border-t p-4"
      >
        <div className="relative">
          <Textarea
            ref={textareaRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Describe your database schema..."
            className="min-h-[80px] resize-none pr-12"
            disabled={isLoading}
          />
          <Button
            type="submit"
            size="icon"
            className="absolute right-2 bottom-2"
            disabled={!input.trim() || isLoading}
          >
            <Send className="h-4 w-4" />
          </Button>
        </div>
      </form>
    </div>
  );
};
