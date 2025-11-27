export function validateEmail(email: string) {
  const emailPattern = /^[\w-\.]+@([\w-]+\.)+[\w-]{2,}$/gi;
  return emailPattern.test(email);
}

export function validatePassword(password: string) {
  const passwordPattern = /^(?=.*[A-Z])(?=.*[a-z])(?=.*\d).{8,}$/;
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

export function generatePassword(length = 8) {
  const uppercaseChars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const lowercaseChars = 'abcdefghijklmnopqrstuvwxyz';
  const numberChars = '0123456789';
  const symbolChars = '!@#$%^&*()_+{}[];:<>,.?/~';

  let password = '';

  password += uppercaseChars[Math.floor(Math.random() * uppercaseChars.length)];
  password += lowercaseChars[Math.floor(Math.random() * lowercaseChars.length)];
  password += numberChars[Math.floor(Math.random() * numberChars.length)];
  password += symbolChars[Math.floor(Math.random() * symbolChars.length)];

  const remainingLength = length - password.length;

  for (let i = 0; i < remainingLength; i++) {
    const charSets = [uppercaseChars, lowercaseChars, numberChars, symbolChars];
    const selectedCharSet =
      charSets[Math.floor(Math.random() * charSets.length)];
    password +=
      selectedCharSet[Math.floor(Math.random() * selectedCharSet.length)];
  }

  password = password
    .split('')
    .sort(() => Math.random() - 0.5)
    .join('');

  return password;
}

export function removeUrlProtocol(urlStr: string): string {
  return urlStr?.replace(/^https?:\/\//, '');
}

export function isStaging(): boolean {
  return ['stag', 'staging'].includes(process.env.BUILD_ENV);
}

export function isProduction(): boolean {
  return ['prod', 'production'].includes(process.env.BUILD_ENV);
}

export function isNotDev(): boolean {
  return isStaging() || isProduction();
}

export function getCookieName(userRole: string): string {
  return `${process.env.BUILD_ENV}.${userRole}.token`;
}

export function formatCurrencyAmount(amount: string | number): string {
  return amount.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}
