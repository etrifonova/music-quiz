import { quizData } from './songs.js'

// DOM elements
const startScreen = document.getElementById("start-screen");
const gameScreen = document.getElementById("game-screen");
const feedbackScreen = document.getElementById("feedback-screen");
const resultsScreen = document.getElementById("results-screen");

let startBtn = document.getElementById("start-btn");
const submitBtn = document.getElementById("submit-btn");
const nextBtn = document.getElementById("next-btn");
const restartBtn = document.getElementById("restart-btn");

const audioPlayer = document.getElementById("audio-player");
const answerInput = document.getElementById("answer-input");
const timeDisplay = document.getElementById("time");
const progressBar = document.getElementById("progress-bar");
const scoreDisplay = document.getElementById("score");
const finalScoreDisplay = document.getElementById("final-score");
const totalQuestionsDisplay = document.getElementById("total-questions");
const feedbackTitle = document.getElementById("feedback-title");
const feedbackMessage = document.getElementById("feedback-message");
const correctAnswerDisplay = document.getElementById("correct-answer");
const correctAnswerSongDisplay = document.getElementById("correct-song");
const attemptsDisplay = document.getElementById("attempts");
const hintBtn = document.getElementById("hint-btn");

// Game state
let currentQuestionIndex = 0;
let score = 0;
let timeLeft = 0;
let totalTime = 0;
let timer;
let attemptsLeft = 3;
let randomizedQuestions = [];
let usedSongIds = []; // Track used songs by unique ID
let originalQuizData = [];
let currentRoundSongs = []; // Songs for current round (always 10 or less)

// Helper to get unique song ID
function getSongId(song) {
  return `${song.artist}|${song.song}`;
}

// Initialize the game
function initGame() {
  originalQuizData = JSON.parse(JSON.stringify(quizData));
  usedSongIds = [];
  initEventListeners();
}

// Function to initialize event listeners
function initEventListeners() {
  startBtn = document.getElementById("start-btn");
  
  if (startBtn) {
    const newStartBtn = startBtn.cloneNode(true);
    startBtn.parentNode.replaceChild(newStartBtn, startBtn);
    startBtn = newStartBtn;
    startBtn.addEventListener("click", startGame);
  }
  
  // Clone buttons to prevent duplicate listeners
  const buttons = [
    { element: submitBtn, id: "submit-btn" },
    { element: nextBtn, id: "next-btn" },
    { element: restartBtn, id: "restart-btn" },
    { element: hintBtn, id: "hint-btn" }
  ];
  
  buttons.forEach(btn => {
    if (btn.element && btn.element.parentNode) {
      const newBtn = btn.element.cloneNode(true);
      btn.element.parentNode.replaceChild(newBtn, btn.element);
    }
  });
  
  // Reassign after cloning
  const updatedSubmitBtn = document.getElementById("submit-btn");
  const updatedNextBtn = document.getElementById("next-btn");
  const updatedRestartBtn = document.getElementById("restart-btn");
  const updatedHintBtn = document.getElementById("hint-btn");
  const updatedAnswerInput = document.getElementById("answer-input");
  
  if (updatedSubmitBtn) updatedSubmitBtn.addEventListener("click", checkAnswer);
  if (updatedNextBtn) updatedNextBtn.addEventListener("click", nextQuestion);
  if (updatedRestartBtn) updatedRestartBtn.addEventListener("click", restartGame);
  if (updatedHintBtn) updatedHintBtn.addEventListener("click", showHint);
  if (updatedAnswerInput) {
    updatedAnswerInput.addEventListener("keypress", function (e) {
      if (e.key === "Enter") {
        checkAnswer();
      }
    });
  }
}

// Get available songs (not used yet)
function getAvailableSongs() {
  return originalQuizData.filter(song => {
    const songId = getSongId(song);
    return !usedSongIds.includes(songId);
  });
}

// Reset the entire game (clear used songs)
function resetFullGame() {
  usedSongIds = [];
  originalQuizData = JSON.parse(JSON.stringify(quizData));
  currentQuestionIndex = 0;
  score = 0;
  randomizedQuestions = [];
  currentRoundSongs = [];
  
  if (timer) {
    clearInterval(timer);
    timer = null;
  }
  
  if (audioPlayer) {
    audioPlayer.pause();
    audioPlayer.src = '';
  }
}

// Select 10 songs for the next round (or remaining if less than 10)
function selectSongsForNextRound() {
  const availableSongs = getAvailableSongs();
  
  console.log(`Available songs: ${availableSongs.length}`);
  
  // If no songs available, reset everything
  if (availableSongs.length === 0) {
    return null;
  }
  
  // Shuffle available songs
  const shuffled = [...availableSongs];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  
  // Take up to 10 songs
  const songsToTake = Math.min(10, shuffled.length);
  const selectedSongs = shuffled.slice(0, songsToTake);
  
  // Mark these songs as used
  selectedSongs.forEach(song => {
    const songId = getSongId(song);
    usedSongIds.push(songId);
  });
  
  console.log(`Selected ${selectedSongs.length} songs for this round`);
  
  return selectedSongs;
}

// Show message when all songs are played
function showAllSongsPlayedMessage() {
  // Clear any existing timer
  if (timer) {
    clearInterval(timer);
    timer = null;
  }
  
  // Stop any playing audio
  if (audioPlayer) {
    audioPlayer.pause();
    audioPlayer.src = '';
  }
  
  // Hide all screens
  startScreen.style.display = "none";
  gameScreen.style.display = "none";
  feedbackScreen.style.display = "none";
  resultsScreen.style.display = "none";
  
  // Clear and rebuild start screen
  startScreen.innerHTML = `
    <h1>Музыкальный квиз</h1>
    <h2>🎉 Поздравляем! 🎉</h2>
    <p>Вы прошли все ${originalQuizData.length} песен!</p>
    <p>Хотите сыграть снова?</p>
    <button id="reset-all-btn" class="btn">Начать заново</button>
  `;
  
  startScreen.style.display = "block";
  
  const resetAllBtn = document.getElementById("reset-all-btn");
  if (resetAllBtn) {
    resetAllBtn.addEventListener("click", function() {
      resetFullGame();
      // Reset start screen to original
      startScreen.innerHTML = `
        <h1>Музыкальный квиз</h1>
        <p>Угадайте исполнителя по отрывку.</p>
        <p>
          Если исполнителей несколько, пишите их подряд, без знаков препинания и
          союзов (пример: Madonna Justin Timberlake)
        </p>
        <button id="start-btn" class="btn">Начать</button>
      `;
      initEventListeners();
      showScreen(startScreen);
    });
  }
}

// Start the game
function startGame() {
  // Clear any existing timer
  if (timer) {
    clearInterval(timer);
    timer = null;
  }
  
  // Reset audio
  if (audioPlayer) {
    audioPlayer.pause();
    audioPlayer.src = '';
  }
  
  // Select songs for this round
  currentRoundSongs = selectSongsForNextRound();
  
  // Check if we have songs to play
  if (!currentRoundSongs || currentRoundSongs.length === 0) {
    showAllSongsPlayedMessage();
    return;
  }
  
  // Set up the round
  randomizedQuestions = currentRoundSongs;
  currentQuestionIndex = 0;
  score = 0;
  scoreDisplay.textContent = score;
  
  showScreen(gameScreen);
  loadQuestion();
}

// Load a question
function loadQuestion() {
  // Check if we've completed all questions in this round
  if (currentQuestionIndex >= randomizedQuestions.length) {
    showResults();
    return;
  }
  
  // Clear previous audio event listeners
  audioPlayer.oncanplaythrough = null;
  audioPlayer.onloadedmetadata = null;
  
  // Clear any existing timer
  if (timer) {
    clearInterval(timer);
    timer = null;
  }
  
  const question = randomizedQuestions[currentQuestionIndex];
  
  // Safety check
  if (!question || !question.audio) {
    console.error("Question missing audio:", question);
    nextQuestion();
    return;
  }
  
  audioPlayer.src = question.audio;
  answerInput.value = "";
  attemptsLeft = 3;
  attemptsDisplay.textContent = attemptsLeft;
  hintBtn.style.visibility = "visible";
  
  // Reset timer values
  timeLeft = 0;
  totalTime = 0;
  timeDisplay.textContent = "Loading...";
  progressBar.style.width = "0%";
  
  let timerStarted = false;
  
  // Get audio duration
  const metadataHandler = function() {
    if (audioPlayer.duration !== Infinity && audioPlayer.duration > 0) {
      totalTime = Math.floor(audioPlayer.duration) + 20;
      timeLeft = totalTime;
      timeDisplay.textContent = timeLeft;
    }
    audioPlayer.removeEventListener('loadedmetadata', metadataHandler);
  };
  audioPlayer.addEventListener('loadedmetadata', metadataHandler);
  
  // Auto-play the audio
  audioPlayer.oncanplaythrough = function() {
    audioPlayer.play().catch(e => {
      console.log("Playback failed:", e);
      if (!timerStarted && totalTime === 0) {
        totalTime = 30;
        timeLeft = totalTime;
        timeDisplay.textContent = timeLeft;
        startTimer();
        timerStarted = true;
      }
    });
    
    if (!timerStarted) {
      if (totalTime === 0) {
        totalTime = 30;
        timeLeft = totalTime;
        timeDisplay.textContent = timeLeft;
      }
      startTimer();
      timerStarted = true;
    }
  };
  
  // Fallback timeout
  setTimeout(() => {
    if (!timerStarted && totalTime === 0) {
      console.log("Audio load timeout - using default timer");
      totalTime = 30;
      timeLeft = totalTime;
      timeDisplay.textContent = timeLeft;
      startTimer();
      timerStarted = true;
    }
  }, 3000);
  
  audioPlayer.load();
}

// Start the timer
function startTimer() {
  if (timer) {
    clearInterval(timer);
  }
  
  timer = setInterval(() => {
    if (timeLeft > 0) {
      timeLeft--;
      timeDisplay.textContent = timeLeft;
      const progressPercent = ((totalTime - timeLeft) / totalTime) * 100;
      progressBar.style.width = `${Math.min(100, Math.max(0, progressPercent))}%`;
    } else if (timeLeft <= 0) {
      clearInterval(timer);
      timer = null;
      handleTimeUp();
    }
  }, 1000);
}

// Handle when time is up
function handleTimeUp() {
  if (timeLeft < 0) return;
  
  timeLeft = -1;
  
  if (audioPlayer) {
    audioPlayer.pause();
  }
  
  showFeedback(false, "Время вышло!");
}

// Check the answer
function checkAnswer() {
  if (timeLeft <= 0 || !randomizedQuestions[currentQuestionIndex]) return;
  
  const userAnswer = answerInput.value.trim().toLowerCase();
  const correctAnswer = randomizedQuestions[currentQuestionIndex].artist.toLowerCase();
  
  if (userAnswer === "") return;
  
  if (userAnswer === correctAnswer) {
    if (timer) {
      clearInterval(timer);
      timer = null;
    }
    if (audioPlayer) {
      audioPlayer.pause();
    }
    score++;
    scoreDisplay.textContent = score;
    showFeedback(true);
  } else {
    attemptsLeft--;
    attemptsDisplay.textContent = attemptsLeft;
    
    if (attemptsLeft <= 0) {
      if (timer) {
        clearInterval(timer);
        timer = null;
      }
      if (audioPlayer) {
        audioPlayer.pause();
      }
      showFeedback(false, "Неверно! Попытки закончились.");
    } else {
      answerInput.value = "";
      answerInput.placeholder = "Попробуйте снова...";
      setTimeout(() => {
        answerInput.placeholder = "Введите исполнителя...";
      }, 1000);
    }
  }
}

// Show feedback
function showFeedback(isCorrect, message) {
  showScreen(feedbackScreen);
  feedbackTitle.textContent = isCorrect ? "Верно!" : "Неверно!";
  feedbackTitle.className = isCorrect ? "correct" : "incorrect";
  feedbackMessage.textContent = message || (isCorrect ? "Правильно!" : "Неправильно!");
  correctAnswerDisplay.textContent = randomizedQuestions[currentQuestionIndex]?.artist || "Unknown";
  correctAnswerSongDisplay.textContent = randomizedQuestions[currentQuestionIndex]?.song || "Unknown";
}

// Show hint
function showHint() {
  if (randomizedQuestions[currentQuestionIndex]) {
    alert(`Подсказка: ${randomizedQuestions[currentQuestionIndex].hint}`);
    hintBtn.style.visibility = "hidden";
  }
}

// Next question
function nextQuestion() {
  currentQuestionIndex++;
  if (currentQuestionIndex < randomizedQuestions.length) {
    showScreen(gameScreen);
    loadQuestion();
  } else {
    showResults();
  }
}

// Show results for current round
function showResults() {
  showScreen(resultsScreen);
  finalScoreDisplay.textContent = score;
  totalQuestionsDisplay.textContent = randomizedQuestions.length;
}

// Restart game (start a new round with fresh songs)
function restartGame() {
  // Clear timer
  if (timer) {
    clearInterval(timer);
    timer = null;
  }
  
  // Stop and clear audio
  if (audioPlayer) {
    audioPlayer.pause();
    audioPlayer.src = '';
  }
  
  // Check if we have more songs available for another round
  const availableSongs = getAvailableSongs();
  
  if (availableSongs.length === 0) {
    // No songs left - offer full reset
    showAllSongsPlayedMessage();
  } else {
    // Show start screen to begin new round with remaining songs
    showScreen(startScreen);
  }
}

// Show a specific screen
function showScreen(screen) {
  startScreen.style.display = "none";
  gameScreen.style.display = "none";
  feedbackScreen.style.display = "none";
  resultsScreen.style.display = "none";
  
  screen.style.display = "block";
}

// Initialize the game when the page loads
window.onload = initGame;