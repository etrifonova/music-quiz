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
const playbackStatus = document.getElementById("playback-status");

// Game state
let currentQuestionIndex = 0;
let score = 0;
let timeLeft = 0;
let totalTime = 0;
let timer;
let attemptsLeft = 3;
let isPlaying = false;
let audioFinished = false;
let randomizedQuestions = [];
let usedSongs = []; // Track used songs across games

// Function to initialize event listeners
function initEventListeners() {
  // Re-get the start button element since it was recreated
  startBtn = document.getElementById("start-btn");
  
  if (startBtn) {
    startBtn.addEventListener("click", startGame);
  }
  
  submitBtn.addEventListener("click", checkAnswer);
  nextBtn.addEventListener("click", nextQuestion);
  restartBtn.addEventListener("click", restartGame);
  hintBtn.addEventListener("click", showHint);
  answerInput.addEventListener("keypress", function (e) {
    if (e.key === "Enter") {
      checkAnswer();
    }
  });
}

// Initialize the game
function initGame() {
  initEventListeners();
}

// Function to get available songs (not used yet)
function getAvailableSongs() {
  return quizData.filter(song => 
    !usedSongs.some(used => used.artist === song.artist && used.audio === song.audio)
  );
}

// Function to randomize and select 10 questions from available pool
function randomizeQuestions() {
  const availableSongs = getAvailableSongs();
  console.log(availableSongs);
  
  // Check if we have enough songs
  if (availableSongs.length < 10) {
    return null; // Not enough songs
  }

  // Fisher-Yates shuffle algorithm on available songs
  const shuffledSongs = [...availableSongs];
  for (let i = shuffledSongs.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffledSongs[i], shuffledSongs[j]] = [shuffledSongs[j], shuffledSongs[i]];
  }

  // Select first 10 songs and mark them as used
  randomizedQuestions = shuffledSongs.slice(0, 10);
  usedSongs.push(...randomizedQuestions);
  
  return randomizedQuestions;
}

// Show message when all songs are played
function showAllSongsPlayedMessage() {
  // Hide all screens first
  startScreen.style.display = "none";
  gameScreen.style.display = "none";
  feedbackScreen.style.display = "none";
  resultsScreen.style.display = "none";

  const messageElement = document.createElement('div');
  messageElement.className = 'all-songs-message';
  messageElement.innerHTML = `
    <h2>Песни закончились</h2>
    <p>Вы можете отыграть их заново.</p>
    <button id="play-again-btn" class="btn">Играть снова</button>
  `;
  
  startScreen.innerHTML = '';
  startScreen.appendChild(messageElement);
  startScreen.style.display = 'block';
  
  document.getElementById('play-again-btn').addEventListener('click', function() {
    usedSongs = []; // Reset the used songs array
    // Reset to original start screen
    startScreen.innerHTML = `
        <p>Угадайте исполнителя по отрывку.</p>
        <p>
          Если исполнителей несколько, пишите их подряд, без знаков препинания и
          союзов (пример: Madonna Justin Timberlake)
        </p>
      <button id="start-btn" class="btn">Начать викторину</button>
    `;
    // Re-initialize event listeners for the new button
    initEventListeners();
  });
}

// Start the game
function startGame() {
  // Randomize and select 10 questions before starting
  const questions = randomizeQuestions();
  
  if (!questions) {
    showAllSongsPlayedMessage();
    return;
  }
  
  currentQuestionIndex = 0;
  score = 0;
  scoreDisplay.textContent = score;
  
  showScreen(gameScreen);
  loadQuestion();
}

// Load a question
function loadQuestion() {
  if (currentQuestionIndex >= randomizedQuestions.length) {
    showResults();
    return;
  }

  const question = randomizedQuestions[currentQuestionIndex];
  audioPlayer.src = question.audio;
  answerInput.value = "";
  attemptsLeft = 3;
  attemptsDisplay.textContent = attemptsLeft;
  hintBtn.style.visibility = "visible";
  audioFinished = false;

  // Reset timer values - will be set properly when audio loads
  timeLeft = 0;
  totalTime = 0;
  timeDisplay.textContent = "Loading...";
  progressBar.style.width = "0%";

  // Once audio is loaded, the loadedmetadata event will fire
  audioPlayer.load();
  
  // Auto-play the audio once it's loaded
  audioPlayer.oncanplaythrough = function() {
    audioPlayer.play();
    isPlaying = true;
    
    // If we still don't have the duration, set a default
    if (totalTime === 0) {
      totalTime = 30; // Default fallback if we can't get duration
      timeLeft = totalTime;
      timeDisplay.textContent = timeLeft;
    }
    
    startTimer();
  };

  // Add event listener to get audio duration once it's loaded
  audioPlayer.addEventListener('loadedmetadata', function() {
    if (audioPlayer.duration !== Infinity && audioPlayer.duration > 0) {
      // Set total time to audio duration + 20 seconds
      totalTime = Math.floor(audioPlayer.duration) + 20;
      timeLeft = totalTime;
      timeDisplay.textContent = timeLeft;
    }
  });
}

// Start the timer
function startTimer() {
  clearInterval(timer);
  timer = setInterval(() => {
    if (timeLeft > 0) {
      timeLeft--;
      timeDisplay.textContent = timeLeft;
      progressBar.style.width = `${((totalTime - timeLeft) / totalTime) * 100}%`;
    } else if (timeLeft <= 0) {
      clearInterval(timer);
      handleTimeUp();
    }
  }, 1000);
}

// Handle when time is up
function handleTimeUp() {
  isPlaying = false;
  audioPlayer.pause();
  showFeedback(false, "Время вышло!");
}

// Check the answer
function checkAnswer() {
  // Allow checking answer even if audio has finished but time is still left
  if (timeLeft <= 0) return;

  const userAnswer = answerInput.value.trim().toLowerCase();
  const correctAnswer = randomizedQuestions[currentQuestionIndex].artist.toLowerCase();

  if (userAnswer === "") return;

  if (userAnswer === correctAnswer) {
    clearInterval(timer);
    isPlaying = false;
    audioPlayer.pause(); // Stop playback
    score++;
    scoreDisplay.textContent = score;
    showFeedback(true);
  } else {
    attemptsLeft--;
    attemptsDisplay.textContent = attemptsLeft;

    if (attemptsLeft <= 0) {
      clearInterval(timer);
      isPlaying = false;
      audioPlayer.pause(); // Stop playback
      showFeedback(false, "Неверно! Попытки закончились.");
    } else {
      // Show error but allow another try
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
  feedbackMessage.textContent = message;
  feedbackMessage.className = isCorrect ? "correct" : "incorrect";
  correctAnswerDisplay.textContent = randomizedQuestions[currentQuestionIndex].artist;
  correctAnswerSongDisplay.textContent = randomizedQuestions[currentQuestionIndex].song;
}

// Show hint
function showHint() {
  alert(`Подсказка: ${randomizedQuestions[currentQuestionIndex].hint}`);
  hintBtn.style.visibility = "hidden";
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

// Show results
function showResults() {
  // Check if we have enough songs for another game
  const availableSongs = getAvailableSongs();
  if (availableSongs.length < 10) {
    showAllSongsPlayedMessage();
  } else {
    showScreen(resultsScreen);
    finalScoreDisplay.textContent = score;
    totalQuestionsDisplay.textContent = randomizedQuestions.length;
  }
}

// Restart game
function restartGame() {
  currentQuestionIndex = 0;
  score = 0;
  scoreDisplay.textContent = score;
  
  // Check if we have enough songs for another game
  const availableSongs = getAvailableSongs();
  if (availableSongs.length < 10) {
    showAllSongsPlayedMessage();
  } else {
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