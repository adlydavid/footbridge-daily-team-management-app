import { useState } from 'react';
import { Sparkles, X, Zap } from 'lucide-react';

interface AISmartEntryProps {
  apiUrl: string;
  headers: Record<string, string>;
  onSuccess: () => void;
}

export function AISmartEntryButton({ apiUrl, headers, onSuccess }: AISmartEntryProps) {
  const [showModal, setShowModal] = useState(false);
  const [inputText, setInputText] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState('');

  const handleSubmit = async () => {
    if (!inputText.trim()) {
      setError('Please paste some data first');
      return;
    }

    setIsProcessing(true);
    setError('');
    setResult(null);

    try {
      console.log('🤖 Sending to AI for intelligent parsing...');
      const response = await fetch(`${apiUrl}/ai-smart-entry`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ text: inputText }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error('API Error:', errorText);
        throw new Error(`Failed to process: ${errorText}`);
      }

      const data = await response.json();
      console.log('✅ AI Response:', data);

      setResult(data);
      
      if (data.success) {
        // Refresh data after 2 seconds
        setTimeout(() => {
          onSuccess();
          setShowModal(false);
          setInputText('');
          setResult(null);
        }, 2000);
      }
    } catch (err: any) {
      console.error('❌ Error:', err);
      setError(err.message || 'Failed to process data');
    } finally {
      setIsProcessing(false);
    }
  };

  const getCategoryLabel = (category: string) => {
    switch (category) {
      case 'kpis': return '📊 KPIs';
      case 'notes': return '💬 1-on-1 Notes';
      case 'goals': return '🎯 Goals';
      case 'work': return '💼 Work Items';
      case 'structure': return '📅 Daily Structure';
      default: return category;
    }
  };

  const getCategoryColor = (category: string) => {
    switch (category) {
      case 'kpis': return 'bg-blue-50 border-blue-200 text-blue-900';
      case 'notes': return 'bg-green-50 border-green-200 text-green-900';
      case 'goals': return 'bg-purple-50 border-purple-200 text-purple-900';
      case 'work': return 'bg-orange-50 border-orange-200 text-orange-900';
      case 'structure': return 'bg-indigo-50 border-indigo-200 text-indigo-900';
      default: return 'bg-gray-50 border-gray-200 text-gray-900';
    }
  };

  return (
    <>
      <button
        onClick={() => setShowModal(true)}
        className="px-4 py-2 bg-gradient-to-r from-purple-600 via-pink-600 to-blue-600 text-white rounded-lg hover:from-purple-700 hover:via-pink-700 hover:to-blue-700 transition text-sm font-medium flex items-center gap-2 shadow-lg hover:shadow-xl"
      >
        <Zap className="w-4 h-4" />
        AI Smart Entry
      </button>

      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl p-6 w-full max-w-3xl max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="flex justify-between items-center mb-6">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-purple-600 via-pink-600 to-blue-600 flex items-center justify-center">
                  <Sparkles className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-gray-900">AI Smart Entry</h3>
                  <p className="text-sm text-gray-600">Paste anything - AI figures out where it goes</p>
                </div>
              </div>
              <button onClick={() => setShowModal(false)} className="text-gray-400 hover:text-gray-600 transition">
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="space-y-5">
              {/* Text Input */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Paste Your Data
                </label>
                <textarea
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  className="w-full h-64 px-4 py-3 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500 text-sm font-mono resize-none transition"
                  placeholder={`Paste data in ANY format. AI will figure it out!

Examples:

📊 KPIs:
Justin: 45 calls, 12 MOATs, 4 submissions
Reed: 38 calls, 15 MOATs

💬 1-on-1 Notes:
Justin had a great week! Closed 3 deals.
Issue: needs help with pipeline management.
Coaching: work on time blocking.

🎯 Goals:
Charlotte: Increase weekly BCs by 25%
Reed: Complete sales training by end of month

💼 Work Items:
Everyone: Complete Q2 planning docs (High priority)

📅 Daily Structure:
All recruiters: 
8-9am: Review pipeline
9-12pm: Outreach calls
12-1pm: Lunch...`}
                />
              </div>

              {/* Error Display */}
              {error && (
                <div className="p-4 bg-red-50 border-2 border-red-200 rounded-lg text-sm text-red-800 font-medium">
                  ⚠️ {error}
                </div>
              )}

              {/* Success Result */}
              {result && result.success && (
                <div className={`p-5 border-2 rounded-lg ${getCategoryColor(result.category)}`}>
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <div className="font-bold text-lg mb-1">
                        ✅ Detected as: {getCategoryLabel(result.category)}
                      </div>
                      <div className="text-sm opacity-80">
                        {result.reason} ({Math.round(result.confidence * 100)}% confident)
                      </div>
                    </div>
                  </div>
                  
                  <div className="mt-4 pt-4 border-t border-current border-opacity-20">
                    <div className="font-semibold mb-2">📝 {result.message}</div>
                    <div className="space-y-1.5 text-sm">
                      {result.results.map((r: any, i: number) => (
                        <div key={i} className="flex items-start gap-2">
                          <span className="opacity-70">•</span>
                          <span>
                            <strong>{r.employee}</strong>: {r.action}
                            {r.title && ` - "${r.title}"`}
                            {r.type && ` (${r.type})`}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="mt-4 text-sm opacity-75 italic">
                    🔄 Auto-refreshing in 2 seconds...
                  </div>
                </div>
              )}

              {/* Submit Button */}
              <button
                onClick={handleSubmit}
                disabled={isProcessing || !inputText.trim()}
                className={`w-full px-6 py-4 rounded-lg font-bold text-white transition flex items-center justify-center gap-3 shadow-lg text-base ${
                  isProcessing || !inputText.trim()
                    ? 'bg-gray-400 cursor-not-allowed'
                    : 'bg-gradient-to-r from-purple-600 via-pink-600 to-blue-600 hover:from-purple-700 hover:via-pink-700 hover:to-blue-700 hover:shadow-xl'
                }`}
              >
                {isProcessing ? (
                  <>
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    AI is thinking...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-5 h-5" />
                    Process with AI
                  </>
                )}
              </button>

              {/* Instructions */}
              <div className="mt-5 p-5 bg-gradient-to-br from-blue-50 to-purple-50 rounded-lg border border-blue-200">
                <div className="font-bold text-blue-900 mb-3 flex items-center gap-2">
                  <Sparkles className="w-4 h-4" />
                  How AI Smart Entry Works:
                </div>
                <ol className="list-decimal list-inside space-y-2 text-sm text-blue-800">
                  <li><strong>Paste any data</strong> - from Slack, Excel, email, notes, anywhere</li>
                  <li><strong>AI analyzes</strong> what type of data it is (KPIs, notes, goals, work, structure)</li>
                  <li><strong>AI extracts</strong> employee names, metrics, dates, and details</li>
                  <li><strong>Fuzzy matching</strong> - works with first names, partial names, etc.</li>
                  <li><strong>Auto-saves</strong> to the correct category in Supabase</li>
                  <li><strong>Applies to all</strong> if no specific employee is mentioned</li>
                </ol>
                <div className="mt-3 pt-3 border-t border-blue-300 text-xs text-blue-700 font-medium">
                  💡 Pro tip: The more natural your language, the better AI understands it!
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
