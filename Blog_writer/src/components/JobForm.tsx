import { useState } from "react";
import {
  Plus,
  Rocket,
  Loader2,
  Lightbulb,
  Search,
  CheckCircle,
  XCircle,
} from "lucide-react";

interface JobFormProps {
  onSubmit: (jobData: {
    text?: string;
    topic?: string;
    query?: string;
  }) => Promise<void>;
}

export function JobForm({ onSubmit }: JobFormProps) {
  const [formData, setFormData] = useState({
    text: "",
    topic: "",
    query: "",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [message, setMessage] = useState<{
    text: string;
    type: "success" | "error";
  } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.text && !formData.topic && !formData.query) {
      setMessage({
        text: "Please provide some text for your Opal query.",
        type: "error",
      });
      return;
    }

    setIsSubmitting(true);
    setMessage(null);

    try {
      await onSubmit(formData);
      setFormData({ text: "", topic: "", query: "" });
      setMessage({
        text: "Job submitted successfully!",
        type: "success",
      });
    } catch (error) {
      setMessage({
        text: error instanceof Error ? error.message : "Failed to submit job",
        type: "error",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  return (
    <div className="panel">
      <div className="flex items-center mb-6">
        <Plus className="h-6 w-6 text-primary-500 mr-3" />
        <h2 className="text-xl font-bold text-gray-800">Submit New Job</h2>
      </div>

      {message && (
        <div
          className={`p-4 rounded-lg mb-6 ${
            message.type === "success"
              ? "bg-green-50 border border-green-200 text-green-700"
              : "bg-red-50 border border-red-200 text-red-700"
          }`}
        >
          <div className="flex items-center">
            {message.type === "success" ? (
              <CheckCircle className="h-5 w-5 mr-2" />
            ) : (
              <XCircle className="h-5 w-5 mr-2" />
            )}
            {message.text}
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        <div>
          <label
            htmlFor="text"
            className="block text-sm font-semibold text-gray-700 mb-2"
          >
            <Rocket className="h-4 w-4 inline mr-2" />
            Opal Query
          </label>
          <textarea
            id="text"
            name="text"
            value={formData.text}
            onChange={handleInputChange}
            rows={4}
            className="form-input"
            placeholder="Enter your Opal query or instructions..."
          />
          <p className="text-sm text-gray-500 mt-1">
            This is the main text that will be sent to Opal for processing.
          </p>
        </div>

        <details className="border border-gray-200 rounded-lg p-4">
          <summary className="cursor-pointer text-sm font-medium text-gray-600 hover:text-gray-800">
            Advanced Options (Legacy)
          </summary>
          <div className="mt-4 space-y-4">
            <div>
              <label
                htmlFor="topic"
                className="block text-sm font-semibold text-gray-700 mb-2"
              >
                <Lightbulb className="h-4 w-4 inline mr-2" />
                Topic (Optional)
              </label>
              <input
                type="text"
                id="topic"
                name="topic"
                value={formData.topic}
                onChange={handleInputChange}
                className="form-input"
                placeholder="Enter the topic for your Opal query..."
              />
            </div>

            <div>
              <label
                htmlFor="query"
                className="block text-sm font-semibold text-gray-700 mb-2"
              >
                <Search className="h-4 w-4 inline mr-2" />
                Query (Optional)
              </label>
              <textarea
                id="query"
                name="query"
                value={formData.query}
                onChange={handleInputChange}
                rows={3}
                className="form-input"
                placeholder="Enter your detailed query or instructions..."
              />
            </div>
          </div>
        </details>

        <button
          type="submit"
          disabled={isSubmitting}
          className="btn-primary w-full flex items-center justify-center"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="h-5 w-5 mr-2 animate-spin" />
              Submitting...
            </>
          ) : (
            <>
              <Rocket className="h-5 w-5 mr-2" />
              Submit Job
            </>
          )}
        </button>
      </form>
    </div>
  );
}
