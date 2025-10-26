export const dynamic = "force-dynamic";

export default function QuizTerminated() {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-red-50">
      <div className="bg-white p-8 rounded-lg shadow-lg max-w-md text-center">
        <h1 className="text-3xl font-bold text-red-600 mb-4">
          Quiz Terminated
        </h1>
        <p className="text-gray-700 mb-6">
          Your quiz has been terminated due to violation of quiz rules. This
          attempt has been recorded.
        </p>
        <a
          href="/"
          className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700"
        >
          Return Home
        </a>
      </div>
    </div>
  );
}
