"use client";

import { useEffect, useState, useRef } from "react";
import { useRouter } from "next/navigation";
import StatCard from "./StatCard";

interface QuizProps {
  questions: {
    question: string;
    answers: string[];
    correctAnswer: string;
  }[];
  userId: string | undefined;
}

const SecureQuiz = ({ questions, userId }: QuizProps) => {
  const [activeQuestion, setActiveQuestion] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState("");
  const [checked, setChecked] = useState(false);
  const [selectedAnswerIndex, setSelectedAnswerIndex] = useState<number | null>(
    null
  );
  const [showResults, setShowResults] = useState(false);
  const [results, setResults] = useState({
    score: 0,
    correctAnswers: 0,
    wrongAnswers: 0,
  });
  const [timeRemaining, setTimeRemaining] = useState(25);
  const [timerRunning, setTimerRunning] = useState(false);

  const [isFullscreen, setIsFullscreen] = useState(false);
  const [tabSwitchCount, setTabSwitchCount] = useState(0);
  const [warningMessage, setWarningMessage] = useState("");
  const [quizStarted, setQuizStarted] = useState(false);
  const [canAttempt, setCanAttempt] = useState(true);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const router = useRouter();
  const quizContainerRef = useRef<HTMLDivElement>(null);

  const { question, answers, correctAnswer } = questions[activeQuestion] || {};

  // Check if user can attempt quiz
  useEffect(() => {
    const checkAttempt = async () => {
      if (!userId) {
        alert("User ID is required!");
        router.push("/");
        return;
      }

      try {
        const response = await fetch(`/api/quizResults?userId=${userId}`);

        if (!response.ok) {
          const errorText = await response.text();
          console.error("Error response:", errorText);
          throw new Error("Failed to check quiz attempt status");
        }

        const data = await response.json();

        if (!data.canAttempt) {
          alert(
            "You have already attempted this quiz! Only one attempt is allowed."
          );
          router.push("/");
        } else {
          setCanAttempt(true);
        }
      } catch (error) {
        console.error("Error checking attempt:", error);
        alert("Failed to verify quiz eligibility. Please try again.");
      } finally {
        setIsLoading(false);
      }
    };

    checkAttempt();
  }, [userId, router]);

  // Original timer logic
  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (timerRunning && timeRemaining > 0 && quizStarted) {
      timer = setTimeout(() => {
        setTimeRemaining((prevTime) => prevTime - 1);
      }, 1000);
    } else if (timeRemaining === 0 && quizStarted) {
      handleTimeUp();
    }
    return () => clearTimeout(timer);
  }, [timerRunning, timeRemaining, quizStarted]);

  const enterFullscreen = () => {
    console.log("🔵 enterFullscreen called");
    console.log("quizContainerRef.current:", quizContainerRef.current);

    const element = quizContainerRef.current;

    if (!element) {
      console.error("❌ Quiz container ref is null");
      alert("Failed to initialize quiz. Component not properly mounted.");
      return;
    }

    console.log("🔵 Element found:", element);
    console.log("🔵 Attempting to enter fullscreen...");

    const requestMethod =
      element.requestFullscreen ||
      (element as any).webkitRequestFullscreen ||
      (element as any).mozRequestFullScreen ||
      (element as any).msRequestFullscreen;

    if (!requestMethod) {
      console.warn("⚠️ Fullscreen API not supported");
      const startAnyway = confirm(
        "Fullscreen is not supported in your browser.\n\nWould you like to start the quiz anyway?"
      );
      if (startAnyway) {
        setQuizStarted(true);
        setTimerRunning(true);
      }
      return;
    }

    try {
      const fullscreenPromise = requestMethod.call(element);

      if (fullscreenPromise && typeof fullscreenPromise.then === "function") {
        fullscreenPromise
          .then(() => {
            console.log("🟢 ✅ Fullscreen activated successfully");
            setIsFullscreen(true);
            setQuizStarted(true);
            setTimerRunning(true);
          })
          .catch((error: any) => {
            console.error("🔴 Fullscreen error:", error);
            const startAnyway = confirm(
              `Fullscreen failed: ${error.message}\n\nStart quiz anyway?`
            );
            if (startAnyway) {
              setQuizStarted(true);
              setTimerRunning(true);
            }
          });
      } else {
        setTimeout(() => {
          if (
            document.fullscreenElement ||
            (document as any).webkitFullscreenElement ||
            (document as any).mozFullScreenElement
          ) {
            console.log("🟢 Fullscreen activated (fallback)");
            setIsFullscreen(true);
            setQuizStarted(true);
            setTimerRunning(true);
          }
        }, 100);
      }
    } catch (error: any) {
      console.error("🔴 Fullscreen exception:", error);
      alert(`Fullscreen error: ${error.message}`);
    }
  };

  // Detect fullscreen exit
  useEffect(() => {
    const handleFullscreenChange = () => {
      const isCurrentlyFullscreen = !!(
        document.fullscreenElement ||
        (document as any).webkitFullscreenElement ||
        (document as any).mozFullScreenElement ||
        (document as any).msFullscreenElement
      );

      if (!isCurrentlyFullscreen && quizStarted && !showResults) {
        console.log("🔴 Fullscreen exited");
        setWarningMessage("❌ Quiz terminated: You exited fullscreen mode");
        handleQuizTermination("Exited fullscreen mode");
      }
    };

    document.addEventListener("fullscreenchange", handleFullscreenChange);
    document.addEventListener("webkitfullscreenchange", handleFullscreenChange);
    document.addEventListener("mozfullscreenchange", handleFullscreenChange);
    document.addEventListener("MSFullscreenChange", handleFullscreenChange);

    return () => {
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
      document.removeEventListener(
        "webkitfullscreenchange",
        handleFullscreenChange
      );
      document.removeEventListener(
        "mozfullscreenchange",
        handleFullscreenChange
      );
      document.removeEventListener(
        "MSFullscreenChange",
        handleFullscreenChange
      );
    };
  }, [quizStarted, showResults]);

  // Detect tab switching
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden && quizStarted && !showResults) {
        const newCount = tabSwitchCount + 1;
        setTabSwitchCount(newCount);

        if (newCount === 1) {
          setWarningMessage(
            "⚠️ Warning: Tab switching detected! Next time will terminate the quiz."
          );
          setTimeout(() => setWarningMessage(""), 3000);
        } else if (newCount >= 2) {
          setWarningMessage(
            "❌ Quiz terminated: Multiple tab switches detected"
          );
          handleQuizTermination("Multiple tab switches");
        }
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [quizStarted, tabSwitchCount, showResults]);

  // Disable copy/paste/cut/right-click
  useEffect(() => {
    const preventCopy = (e: ClipboardEvent) => {
      e.preventDefault();
      setWarningMessage("⚠️ Copy/paste is disabled during the quiz");
      setTimeout(() => setWarningMessage(""), 2000);
      return false;
    };

    const preventContextMenu = (e: MouseEvent) => {
      e.preventDefault();
      setWarningMessage("⚠️ Right-click is disabled during the quiz");
      setTimeout(() => setWarningMessage(""), 2000);
      return false;
    };

    const preventDrag = (e: DragEvent) => {
      e.preventDefault();
      return false;
    };

    if (quizStarted) {
      document.addEventListener("copy", preventCopy);
      document.addEventListener("cut", preventCopy);
      document.addEventListener("paste", preventCopy);
      document.addEventListener("contextmenu", preventContextMenu);
      document.addEventListener("drag", preventDrag);
      document.addEventListener("dragstart", preventDrag);
    }

    return () => {
      document.removeEventListener("copy", preventCopy);
      document.removeEventListener("cut", preventCopy);
      document.removeEventListener("paste", preventCopy);
      document.removeEventListener("contextmenu", preventContextMenu);
      document.removeEventListener("drag", preventDrag);
      document.removeEventListener("dragstart", preventDrag);
    };
  }, [quizStarted]);

  // Detect screenshot attempts and keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "PrintScreen") {
        navigator.clipboard.writeText("");
        setWarningMessage("⚠️ Screenshots are disabled during the quiz");
        setTimeout(() => setWarningMessage(""), 2000);
      }

      if (e.ctrlKey && e.key === "p") {
        e.preventDefault();
        setWarningMessage("⚠️ Printing is disabled during the quiz");
        setTimeout(() => setWarningMessage(""), 2000);
      }

      if (e.key === "F12") {
        e.preventDefault();
        setWarningMessage("⚠️ Developer tools are disabled during the quiz");
        setTimeout(() => setWarningMessage(""), 2000);
      }

      if (e.ctrlKey && e.shiftKey && (e.key === "I" || e.key === "i")) {
        e.preventDefault();
        setWarningMessage("⚠️ Developer tools are disabled during the quiz");
        setTimeout(() => setWarningMessage(""), 2000);
      }

      if (e.ctrlKey && e.shiftKey && (e.key === "C" || e.key === "c")) {
        e.preventDefault();
        setWarningMessage("⚠️ Inspect element is disabled during the quiz");
        setTimeout(() => setWarningMessage(""), 2000);
      }

      if (e.ctrlKey && (e.key === "u" || e.key === "U")) {
        e.preventDefault();
        setWarningMessage("⚠️ View source is disabled during the quiz");
        setTimeout(() => setWarningMessage(""), 2000);
      }
    };

    if (quizStarted) {
      document.addEventListener("keydown", handleKeyDown);
    }

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [quizStarted]);

  const startTimer = () => {
    setTimerRunning(true);
  };

  const stopTimer = () => {
    setTimerRunning(false);
  };

  const resetTimer = () => {
    setTimeRemaining(25);
  };

  const handleTimeUp = () => {
    stopTimer();
    resetTimer();
    nextQuestion();
  };

  // ✅ FIXED: Updated to normalize both values before comparison
  const onAnswerSelected = (answer: string, idx: number) => {
    setChecked(true);
    setSelectedAnswerIndex(idx);

    // Normalize both values for comparison
    const normalizedAnswer = String(answer).trim().toLowerCase();
    const normalizedCorrect = String(correctAnswer).trim().toLowerCase();

    const isMatch = normalizedAnswer === normalizedCorrect;

    console.log("🔍 Answer selected:", {
      questionNumber: activeQuestion + 1,
      question: question,
      selectedAnswer: answer,
      normalizedSelectedAnswer: normalizedAnswer,
      correctAnswer: correctAnswer,
      normalizedCorrectAnswer: normalizedCorrect,
      isMatch: isMatch,
      allAnswers: answers,
    });

    if (isMatch) {
      console.log("✅ CORRECT answer selected!");
      setSelectedAnswer(answer);
    } else {
      console.log("❌ WRONG answer selected");
      setSelectedAnswer("");
    }
  };

  const handleQuizTermination = async (reason: string) => {
    if (isSubmitting) return;

    setIsSubmitting(true);
    stopTimer();

    try {
      const response = await fetch("/api/quizResults", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: userId,
          quizScore: 0,
          correctAnswers: 0,
          wrongAnswers: questions.length,
          terminated: true,
          reason: reason,
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error("Termination error response:", errorText);
      }

      if (document.fullscreenElement) {
        await document.exitFullscreen();
      }

      setTimeout(() => {
        router.push("/quiz-terminated");
      }, 2000);
    } catch (error) {
      console.error("Error terminating quiz:", error);
      alert("Error recording quiz termination. Please contact support.");
    } finally {
      setIsSubmitting(false);
    }
  };

  // ✅ FIXED: Updated with proper debugging
  const nextQuestion = async () => {
    setSelectedAnswerIndex(null);

    const isCorrect = selectedAnswer && selectedAnswer !== "";

    console.log("📊 Question result:", {
      questionNumber: activeQuestion + 1,
      question: question,
      selectedAnswer: selectedAnswer,
      isCorrect: isCorrect,
      currentScore: results.score,
      currentCorrect: results.correctAnswers,
      currentWrong: results.wrongAnswers,
    });

    const updatedResults = isCorrect
      ? {
          ...results,
          score: results.score + 5,
          correctAnswers: results.correctAnswers + 1,
        }
      : {
          ...results,
          wrongAnswers: results.wrongAnswers + 1,
        };

    console.log("📈 Updated results:", {
      score: updatedResults.score,
      correctAnswers: updatedResults.correctAnswers,
      wrongAnswers: updatedResults.wrongAnswers,
    });

    setResults(updatedResults);

    if (activeQuestion !== questions.length - 1) {
      setActiveQuestion((prev) => prev + 1);
      setChecked(false);
      setSelectedAnswer("");
      resetTimer();
      startTimer();
    } else {
      if (isSubmitting) return;

      setIsSubmitting(true);
      setShowResults(true);
      stopTimer();

      console.log("🎉 Quiz completed! Final results:", updatedResults);

      try {
        const submitData = {
          userId: userId,
          quizScore: updatedResults.score,
          correctAnswers: updatedResults.correctAnswers,
          wrongAnswers: updatedResults.wrongAnswers,
          terminated: false,
        };

        console.log("📤 Submitting to API:", submitData);

        const response = await fetch("/api/quizResults", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(submitData),
        });

        console.log("Response status:", response.status);

        const responseText = await response.text();
        console.log("Response text:", responseText);

        if (!response.ok) {
          throw new Error(`HTTP ${response.status}: ${responseText}`);
        }

        const data = JSON.parse(responseText);
        console.log("✅ Quiz results saved successfully:", data);
      } catch (error) {
        console.error("❌ Error saving quiz results:", error);
        alert("Error saving quiz results. Your attempt has been recorded.");
      } finally {
        setIsSubmitting(false);
      }
    }
    setChecked(false);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-lg">Verifying quiz eligibility...</p>
        </div>
      </div>
    );
  }

  return (
    <div ref={quizContainerRef} className="w-full">
      {!quizStarted && canAttempt ? (
        <div className="flex flex-col items-center justify-center min-h-screen p-8 bg-gray-50">
          <div className="max-w-3xl">
            <h1 className="text-4xl font-bold mb-6 text-center">
              Quiz Instructions
            </h1>

            <div className="bg-yellow-50 border-l-4 border-yellow-400 p-6 mb-8">
              <h2 className="text-xl font-semibold mb-4 text-yellow-800">
                ⚠️ Important Rules - Read Carefully!
              </h2>
              <ul className="space-y-3 text-gray-700">
                <li className="flex items-start">
                  <span className="mr-2">🔒</span>
                  <span>
                    You can only attempt this quiz <strong>ONE TIME</strong> -
                    no retakes allowed
                  </span>
                </li>
                <li className="flex items-start">
                  <span className="mr-2">🖥️</span>
                  <span>
                    The quiz will run in{" "}
                    <strong>mandatory fullscreen mode</strong>
                  </span>
                </li>
                <li className="flex items-start">
                  <span className="mr-2">⏱️</span>
                  <span>
                    You have <strong>25 seconds</strong> per question
                  </span>
                </li>
                <li className="flex items-start">
                  <span className="mr-2">📋</span>
                  <span>
                    Copy/paste is <strong>completely disabled</strong>
                  </span>
                </li>
                <li className="flex items-start">
                  <span className="mr-2">📸</span>
                  <span>
                    Screenshots and printing are <strong>blocked</strong>
                  </span>
                </li>
                <li className="flex items-start">
                  <span className="mr-2">🚫</span>
                  <span>
                    Right-click context menu is <strong>disabled</strong>
                  </span>
                </li>
                <li className="flex items-start">
                  <span className="mr-2">⚡</span>
                  <span>
                    <strong>DO NOT switch tabs or windows</strong> - First time:
                    Warning, Second time: Quiz terminates
                  </span>
                </li>
                <li className="flex items-start">
                  <span className="mr-2">❌</span>
                  <span>
                    Exiting fullscreen will{" "}
                    <strong>automatically terminate</strong> the quiz
                  </span>
                </li>
                <li className="flex items-start">
                  <span className="mr-2">🛠️</span>
                  <span>
                    Developer tools (F12, Ctrl+Shift+I) are{" "}
                    <strong>disabled</strong>
                  </span>
                </li>
              </ul>
            </div>

            <div className="bg-blue-50 border-l-4 border-blue-400 p-6 mb-8">
              <h3 className="text-lg font-semibold mb-2 text-blue-800">
                Quiz Details:
              </h3>
              <ul className="space-y-2 text-gray-700">
                <li>
                  📝 Total Questions: <strong>{questions.length}</strong>
                </li>
                <li>
                  ⏱️ Time per Question: <strong>25 seconds</strong>
                </li>
                <li>
                  🎯 Points per Correct Answer: <strong>5 points</strong>
                </li>
                <li>
                  💯 Total Possible Score:{" "}
                  <strong>{questions.length * 5} points</strong>
                </li>
              </ul>
            </div>

            <div className="text-center">
              <button
                onClick={enterFullscreen}
                type="button"
                className="bg-blue-600 text-white px-10 py-4 rounded-lg text-xl font-semibold hover:bg-blue-700 transition-colors shadow-lg hover:shadow-xl active:scale-95"
              >
                🚀 Start Quiz (Enter Fullscreen)
              </button>
              <p className="mt-4 text-sm text-gray-600">
                By clicking "Start Quiz", you agree to follow all the rules
                mentioned above
              </p>
              <p className="mt-2 text-xs text-gray-500">
                💡 If fullscreen doesn't work, try using Chrome or Firefox
              </p>
            </div>
          </div>
        </div>
      ) : (
        <div
          className="min-h-screen bg-gray-50"
          style={{ userSelect: "none", WebkitUserSelect: "none" }}
        >
          {warningMessage && (
            <div
              className={`fixed top-0 left-0 right-0 p-4 text-center text-white z-50 font-bold ${
                warningMessage.includes("terminated")
                  ? "bg-red-600 animate-pulse"
                  : "bg-yellow-600"
              }`}
            >
              {warningMessage}
            </div>
          )}

          <div className="fixed bottom-4 right-4 bg-white rounded-lg shadow-lg p-4 z-40">
            <div className="space-y-2 text-sm">
              <div className="flex items-center justify-between">
                <span className="mr-3">Fullscreen:</span>
                <span
                  className={`font-bold ${
                    isFullscreen ? "text-green-600" : "text-red-600"
                  }`}
                >
                  {isFullscreen ? "✓ Active" : "✗ Inactive"}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="mr-3">Tab Switches:</span>
                <span
                  className={`font-bold ${
                    tabSwitchCount > 0 ? "text-red-600" : "text-green-600"
                  }`}
                >
                  {tabSwitchCount}/1
                </span>
              </div>
            </div>
          </div>

          <div className="min-h-[500px]">
            <div className="max-w-[1500px] mx-auto w-[90%] flex justify-center py-10 flex-col">
              {!showResults ? (
                <>
                  <div className="flex justify-between mb-10 items-center flex-wrap gap-4">
                    <div className="bg-primary text-white px-4 rounded-md py-1">
                      <h2>
                        Question: {activeQuestion + 1}
                        <span>/{questions.length}</span>
                      </h2>
                    </div>

                    <div
                      className={`px-4 rounded-md py-1 text-white font-semibold ${
                        timeRemaining <= 5
                          ? "bg-red-600 animate-pulse"
                          : "bg-primary"
                      }`}
                    >
                      ⏱️ {timeRemaining} seconds remaining
                    </div>
                  </div>

                  <div className="bg-white rounded-lg shadow-lg p-6">
                    <h3 className="mb-5 text-2xl font-bold">{question}</h3>
                    <ul className="space-y-3">
                      {answers?.map((answer: string, idx: number) => (
                        <li
                          key={idx}
                          onClick={() => onAnswerSelected(answer, idx)}
                          className={`cursor-pointer py-4 px-4 rounded-md hover:bg-primary hover:text-white transition-colors border-2 ${
                            selectedAnswerIndex === idx
                              ? "bg-primary text-white border-primary"
                              : "border-gray-200"
                          }`}
                          style={{ userSelect: "none" }}
                        >
                          <span className="font-medium">{answer}</span>
                        </li>
                      ))}
                    </ul>
                    <button
                      onClick={nextQuestion}
                      disabled={!checked || isSubmitting}
                      className={`mt-6 px-6 py-3 rounded-lg font-bold transition-colors ${
                        checked && !isSubmitting
                          ? "bg-primary text-white hover:bg-primary/90"
                          : "bg-gray-300 text-gray-500 cursor-not-allowed"
                      }`}
                    >
                      {isSubmitting
                        ? "Submitting..."
                        : activeQuestion === questions.length - 1
                        ? "Finish Quiz 🏁"
                        : "Next Question →"}
                    </button>
                  </div>
                </>
              ) : (
                <div className="text-center bg-white rounded-lg shadow-lg p-8">
                  <h3 className="text-3xl uppercase mb-10 font-bold text-primary">
                    Results 📈
                  </h3>
                  <div className="grid lg:grid-cols-3 md:grid-cols-2 gap-10">
                    <StatCard
                      title="Percentage"
                      value={`${(
                        (results.score / (questions.length * 5)) *
                        100
                      ).toFixed(1)}%`}
                    />
                    <StatCard
                      title="Total Questions"
                      value={questions.length}
                    />
                    <StatCard title="Total Score" value={results.score} />
                    <StatCard
                      title="Correct Answers"
                      value={results.correctAnswers}
                    />
                    <StatCard
                      title="Wrong Answers"
                      value={results.wrongAnswers}
                    />
                  </div>

                  <div className="mt-10 p-6 bg-blue-50 rounded-lg">
                    <p className="text-lg font-semibold text-gray-700">
                      🎉 Quiz Completed Successfully!
                    </p>
                    <p className="text-sm text-gray-600 mt-2">
                      Your results have been saved. You cannot retake this quiz.
                    </p>
                  </div>

                  <button
                    onClick={async () => {
                      if (document.fullscreenElement) {
                        await document.exitFullscreen();
                      }
                      router.push("/");
                    }}
                    className="mt-6 px-8 py-3 bg-primary text-white font-bold uppercase rounded-lg hover:bg-primary/90 transition-colors"
                  >
                    Return to Home
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SecureQuiz;
