import SecureQuiz from "@/components/SecureQuiz";
import { client } from "@/sanity/lib/client";
import { fetchUsers } from "../(auth)/actions/fetchUsers";

export const dynamic = "force-dynamic";

async function getData() {
  const query = `*[_type == "questions"]{
    question,
    answers,
    correctAnswer
  }`;

  const data = await client.fetch(query);

  const transformedData = data.map((item: any, idx: number) => {
    const correct = String(item.correctAnswer || "")
      .trim()
      .toLowerCase();

    const answers =
      item.answers?.map((ans: string) => String(ans).trim()) || [];

    return {
      question: item.question,
      answers: answers,
      correctAnswer: correct,
    };
  });

  return transformedData;
}

const page = async () => {
  try {
    console.log("🚀 Quiz page loading...");

    const questions = await getData();
    const user = await fetchUsers(); // fetchUsers now works correctly
    const userId = user?.data?.user?.id;

    if (!questions || questions.length === 0) {
      console.error("❌ No questions found from Sanity");
      return (
        <div className="flex items-center justify-center min-h-screen bg-red-50">
          <div className="text-center">
            <h1 className="text-3xl font-bold text-red-600 mb-4">
              No Questions Found
            </h1>
            <p className="text-gray-600 mb-4">
              Please check your Sanity configuration
            </p>
            <div className="bg-red-100 p-4 rounded-lg text-left max-w-md">
              <p className="text-sm text-red-700 font-mono">
                Query: *[_type == "questions"]
              </p>
              <p className="text-sm text-red-700 mt-2">
                Check your Sanity Studio to ensure questions are created with
                _type: "questions"
              </p>
            </div>
          </div>
        </div>
      );
    }

    if (!userId) {
      console.error("❌ User not found");
      return (
        <div className="flex items-center justify-center min-h-screen bg-red-50">
          <div className="text-center">
            <h1 className="text-3xl font-bold text-red-600 mb-4">
              User Not Found
            </h1>
            <p className="text-gray-600">Please login first</p>
          </div>
        </div>
      );
    }

    return <SecureQuiz questions={questions} userId={userId} />;
  } catch (error) {
    console.error("❌ Error loading quiz:", error);
    const errorMessage =
      error instanceof Error ? error.message : "Unknown error";

    return (
      <div className="flex items-center justify-center min-h-screen bg-red-50">
        <div className="text-center">
          <h1 className="text-3xl font-bold text-red-600 mb-4">
            Error Loading Quiz
          </h1>
          <div className="bg-red-100 p-4 rounded-lg text-left max-w-md">
            <p className="text-sm text-red-700 font-bold mb-2">Error Details:</p>
            <p className="text-sm text-red-700 font-mono">{errorMessage}</p>
          </div>
          <p className="text-gray-600 mt-4">Check the console for more details</p>
        </div>
      </div>
    );
  }
};

export default page;
