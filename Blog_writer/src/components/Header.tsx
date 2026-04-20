import { Bot } from "lucide-react";

export function Header() {
  return (
    <div className="panel text-center">
      <div className="flex items-center justify-center mb-4">
        <Bot className="h-12 w-12 text-primary-500 mr-4" />
        <h1 className="text-4xl font-bold gradient-text">
          Opal Runner Dashboard
        </h1>
      </div>
      <p className="text-gray-600 text-lg">
        Real-time monitoring and control for your Opal automation system
      </p>
    </div>
  );
}
