const vscode = require('vscode');
const http = require('http');
const url = require('url'); // Module natif pour parser les query params

let server = null;

function activate(context) {
    const PORT = 9756;

    server = http.createServer((req, res) => {
        // Configuration CORS
        res.setHeader('Access-Control-Allow-Origin', '*');
        res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
        res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

        if (req.method === 'OPTIONS') {
            res.writeHead(204);
            res.end();
            return;
        }

        // Parse l'URL pour récupérer le path et les paramètres (ex: ?type=file)
        const parsedUrl = url.parse(req.url, true);

        if (parsedUrl.pathname === '/context' && req.method === 'GET') {
            const editor = vscode.window.activeTextEditor;
            
            if (!editor) {
                res.writeHead(404, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ error: "Aucun éditeur de texte actif" }));
                return;
            }

            const requestedType = parsedUrl.query.type || 'selection'; // 'selection' par défaut
            let textToReturn = "";
            let responseType = "";

            if (requestedType === 'file') {
                // Récupérer l'intégralité du fichier actif
                textToReturn = editor.document.getText();
                responseType = "file";
            } else {
                // Récupérer uniquement la sélection
                const selection = editor.selection;
                textToReturn = editor.document.getText(selection);
                responseType = "selection";
            }

            if (!textToReturn || textToReturn.trim() === "") {
                res.writeHead(400, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ error: `Le contenu demandé (${responseType}) est vide` }));
                return;
            }

            // Récupérer aussi le nom et le langage du fichier pour donner plus de contexte à l'IA plus tard
            const fileName = editor.document.fileName.split(/[\\/]/).pop();
            const languageId = editor.document.languageId;

            // Envoi de la réponse avec des métadonnées utiles
            res.writeHead(200, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ 
                type: responseType,
                filename: fileName,
                language: languageId,
                code: textToReturn 
            }));
        } else {
            res.writeHead(404);
            res.end();
        }
    });

    server.listen(PORT, () => {
        vscode.window.showInformationMessage(`PromptDock actif sur le port ${PORT}`);
    });
}

function deactivate() {
    if (server) {
        server.close();
    }
}

module.exports = {
    activate,
    deactivate
};