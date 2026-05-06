function findGmail() {
  const text = document.body.innerText;
  const regex = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/gi;
  const matches = text.match(regex);
  return matches ? [...new Set(matches)] : [];
}

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === "findGmail") {
    const emails = findGmail();
    sendResponse({ emails });
  }
});