/**
 * Correctifs pour Google Apps Script (erreur: Identifier 'CONFIG' has already been declared).
 *
 * Pourquoi:
 * - Dans Apps Script, tous les fichiers .gs partagent le même scope global.
 * - Si un autre fichier déclare déjà `const CONFIG = ...`, une seconde déclaration provoque un SyntaxError.
 */

// Singleton global pour éviter la double déclaration de CONFIG entre plusieurs fichiers .gs.
var CONFIG = globalThis.__AGENT_V21_CONFIG__ || (globalThis.__AGENT_V21_CONFIG__ = {
  projectId: 'ddp-bus-web-prd-frlm',
  location: 'global',
  modelId: 'gemini-2.0-flash-001',
  webhookUrl: 'https://chat.googleapis.com/v1/spaces/AAQAcyEWdUQ/messages?key=XXX&token=YYY',

  environment: 'test', // 'test' ou 'prod'
  inputMode: 'bigquery', // 'bigquery' ou 'sheets'

  spreadsheetId: 'COLLE_ICI_L_ID_DU_GOOGLE_SHEET',
  sheetName: 'agent_input',
  logsSheetName: 'agent_logs',

  maxPromptPayloadChars: 50000,
  promptVersion: 'v2.1',

  rayonLimit: 15
});

function buildChatMessage(parsed) {
  return (
    '*' + parsed.title + '*\n\n' +
    '*Statut* : ' + parsed.status + '\n' +
    '*Résumé* : ' + parsed.summary + '\n' +
    '*Anomalies* :\n- ' + parsed.anomalies.join('\n- ') + '\n' +
    '*Recommandation* : ' + parsed.recommendation
  );
}

function handleError(error, execution) {
  const fallbackMessage =
    '*Agent e-commerce - erreur*\n\n' +
    '*Étape* : ' + (execution.step || 'inconnue') + '\n' +
    '*Message* : ' + (error.message || 'Erreur inconnue') + '\n' +
    '*Run ID* : ' + execution.runId + '\n' +
    '*Heure* : ' + new Date().toISOString();

  try {
    postToGoogleChat(CONFIG.webhookUrl, fallbackMessage);
  } catch (chatError) {
    Logger.log('Impossible de notifier l’erreur dans Google Chat : ' + chatError.message);
  }
}

function testBigQueryMode() {
  const previousMode = CONFIG.inputMode;
  try {
    CONFIG.inputMode = 'bigquery';
    runAgentV21();
  } finally {
    CONFIG.inputMode = previousMode;
  }
}

function testSheetsMode() {
  const previousMode = CONFIG.inputMode;
  try {
    CONFIG.inputMode = 'sheets';
    runAgentV21();
  } finally {
    CONFIG.inputMode = previousMode;
  }
}
