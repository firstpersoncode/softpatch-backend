export function validateEmail(email: string) {
  const emailPattern = /^[a-zA-Z0-9._-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,4}$/;
  return emailPattern.test(email);
}

export function validatePassword(password: string) {
  const passwordPattern = /^(?=.*[A-Z])(?=.*[a-z])(?=.*\d).{7,}$/;
  return passwordPattern.test(password);
}

export function getRandomNumber(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

export function generateOTP(len = 6) {
  const randomNumbers = [];
  for (let i = 0; i < len; i++) {
    randomNumbers.push(getRandomNumber(0, 9));
  }

  return randomNumbers;
}
