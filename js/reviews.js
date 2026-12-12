import { firebaseConfig } from "./firebase-config.js";

const form = document.getElementById("feedback-form");
const status = document.getElementById("feedback-status");
const requiredError = document.getElementById("feedback-required-error");
const reviewsList = document.getElementById("approved-reviews");
const firebaseConfigured = Boolean(firebaseConfig.apiKey && firebaseConfig.projectId && firebaseConfig.appId);
let feedbackAttempted = false;
let firebaseServicesPromise;
let database;

function setMessage(container, message, className) {
  const element = document.createElement("p");
  element.className = className;
  element.textContent = message;
  container.replaceChildren(element);
}

function renderReviews(snapshot) {
  const reviews = snapshot.docs
    .map(function (reviewDocument) {
      return reviewDocument.data();
    })
    .filter(function (review) {
      return review.approved === true;
    })
    .sort(function (first, second) {
      const firstTime = first.createdAt && first.createdAt.toMillis ? first.createdAt.toMillis() : 0;
      const secondTime = second.createdAt && second.createdAt.toMillis ? second.createdAt.toMillis() : 0;
      return secondTime - firstTime;
    });

  if (reviews.length === 0) {
    setMessage(reviewsList, "No reviews yet.", "reviews-empty");
    return;
  }

  const reviewCards = reviews.map(function (review) {
    const card = document.createElement("article");
    const heading = document.createElement("div");
    const author = document.createElement("span");
    const stars = document.createElement("span");
    const comment = document.createElement("p");

    card.className = "review-card";
    heading.className = "review-card-heading";
    author.className = "review-author";
    author.textContent = review.name;
    stars.className = "review-stars";
    stars.setAttribute("aria-label", review.rating + " out of 5 stars");
    stars.textContent = "★".repeat(review.rating) + "☆".repeat(5 - review.rating);
    comment.textContent = review.comment;

    heading.append(author, stars);
    card.append(heading, comment);
    return card;
  });

  reviewsList.replaceChildren(...reviewCards);
}

async function getFirebaseServices() {
  if (!firebaseConfigured) {
    throw new Error("Firebase is not configured.");
  }
  if (!firebaseServicesPromise) {
    firebaseServicesPromise = Promise.all([
      import("https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js"),
      import("https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js")
    ]).then(function (modules) {
      const app = modules[0].initializeApp(firebaseConfig);
      database = modules[1].getFirestore(app);
      return modules[1];
    }).catch(function (error) {
      firebaseServicesPromise = undefined;
      throw error;
    });
  }
  return firebaseServicesPromise;
}

async function loadApprovedReviews() {
  try {
    const firestore = await getFirebaseServices();
    const approvedReviewsQuery = firestore.query(
      firestore.collection(database, "reviews"),
      firestore.where("approved", "==", true),
      firestore.limit(30)
    );

    firestore.onSnapshot(
      approvedReviewsQuery,
      renderReviews,
      function () {
        setMessage(reviewsList, "Could not load reviews. Check the Firebase config, Firestore rules, and network connection.", "reviews-error");
      }
    );
  } catch {
    setMessage(reviewsList, "Could not load reviews. Check the Firebase config, Firestore rules, and network connection.", "reviews-error");
  }
}

function updateRequiredFeedback() {
  const fieldNames = ["name", "rating", "comment"];
  const fields = fieldNames.map(function (fieldName) {
    return form.elements.namedItem(fieldName);
  });
  const allFieldsFilled = fields.every(function (field) {
    return field.value.trim().length > 0;
  });

  fields.forEach(function (field) {
    field.classList.toggle("is-required-empty", feedbackAttempted && !field.value.trim());
  });

  const showRequiredError = feedbackAttempted && !allFieldsFilled;
  requiredError.hidden = !showRequiredError;
  requiredError.textContent = showRequiredError ? "All fields are required" : "";
  return allFieldsFilled;
}

function validateReviewField(fieldName) {
  const field = form.elements.namedItem(fieldName);
  const errorElement = document.getElementById("review-" + fieldName + "-error");
  const value = field.value.trim();
  let errorMessage = "";

  if (fieldName === "name") {
    if (!value) {
      errorMessage = "Enter your name.";
    } else if (value.length < 2 || value.length > 40) {
      errorMessage = "Name must be 2–40 characters.";
    }
  } else if (fieldName === "rating") {
    const rating = Number(value);
    if (!value || !Number.isInteger(rating) || rating < 1 || rating > 5) {
      errorMessage = "Choose a rating from 1 to 5 stars.";
    }
  } else if (fieldName === "comment") {
    if (!value) {
      errorMessage = "Enter a comment.";
    } else if (value.length < 5 || value.length > 500) {
      errorMessage = "Comment must be 5–500 characters.";
    }
  }

  field.setAttribute("aria-invalid", String(Boolean(errorMessage)));
  errorElement.textContent = errorMessage;
  return { value: value, valid: !errorMessage };
}

function validateReviewForm() {
  const name = validateReviewField("name");
  const rating = validateReviewField("rating");
  const comment = validateReviewField("comment");
  return {
    name: name.value,
    rating: Number(rating.value),
    comment: comment.value,
    valid: name.valid && rating.valid && comment.valid
  };
}

if (form && status && requiredError && reviewsList) {
  if (firebaseConfigured) {
    loadApprovedReviews();
  } else {
    setMessage(reviewsList, "Firebase config is missing. Add the web app config in js/reviews.js to load reviews.", "reviews-error");
  }

  ["name", "rating", "comment"].forEach(function (fieldName) {
    const field = form.elements.namedItem(fieldName);
    ["input", "change"].forEach(function (eventName) {
      field.addEventListener(eventName, function () {
        if (field.getAttribute("aria-invalid") === "true") {
          validateReviewField(fieldName);
        }
        if (feedbackAttempted) {
          updateRequiredFeedback();
          status.textContent = "";
        }
      });
    });
    field.addEventListener("blur", function () {
      validateReviewField(fieldName);
      if (feedbackAttempted) {
        updateRequiredFeedback();
        status.textContent = "";
      }
    });
  });

  form.addEventListener("submit", async function (event) {
    event.preventDefault();
    feedbackAttempted = true;
    const allFieldsFilled = updateRequiredFeedback();
    const review = validateReviewForm();

    if (!allFieldsFilled) {
      status.textContent = "";
      return;
    }

    if (!review.valid) {
      status.textContent = "Fix the highlighted fields before sending.";
      return;
    }

    if (!firebaseConfigured) {
      status.textContent = "Reviews are not connected yet";
      return;
    }

    const submitButton = form.querySelector("button[type=submit]");
    submitButton.disabled = true;
    status.textContent = "Sending feedback…";

    try {
      const firestore = await getFirebaseServices();
      await firestore.addDoc(firestore.collection(database, "reviews"), {
        name: review.name,
        rating: review.rating,
        comment: review.comment,
        approved: false,
        createdAt: firestore.serverTimestamp()
      });
      form.reset();
      feedbackAttempted = false;
      updateRequiredFeedback();
      status.textContent = "Thanks. Your feedback was sent for review.";
    } catch {
      status.textContent = "Feedback could not be sent. Please try again later.";
    } finally {
      submitButton.disabled = false;
    }
  });
}
