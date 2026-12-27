// Study Buddy: sends the app's emails from YOUR Gmail. This does NOT run on our server:
// paste it into https://script.google.com and deploy it as a web app (docs/forgot-password.md).
//
// The secret is not in this code. It lives in Project Settings → Script Properties → EMAIL_SECRET,
// and must be the same as EMAIL_SCRIPT_SECRET on the server.

function doPost(e) {
  try {
    var secret = PropertiesService.getScriptProperties().getProperty('EMAIL_SECRET');
    var data = JSON.parse(e.postData.contents);
    // Anyone can find this web address, but only our server knows the secret.
    if (!secret || data.secret !== secret) return answer({ ok: false, error: 'wrong secret' });

    MailApp.sendEmail({ to: data.to, subject: data.subject, body: data.text, htmlBody: data.html, name: 'Study Buddy' });
    return answer({ ok: true });
  } catch (error) {
    // Only the kind of error: the full message could contain the person's email address.
    var limit = MailApp.getRemainingDailyQuota() < 1;
    return answer({ ok: false, error: limit ? 'daily email limit reached' : 'could not send (' + error.name + ')' });
  }
}

function answer(result) {
  return ContentService.createTextOutput(JSON.stringify(result)).setMimeType(ContentService.MimeType.JSON);
}

// Run this once in the editor, so Google asks for your permission to send email.
function givePermission() {
  Logger.log('Ready. Emails left today: ' + MailApp.getRemainingDailyQuota());
}
