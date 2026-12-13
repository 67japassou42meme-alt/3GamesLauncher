const {
    app,
    BrowserWindow,
    ipcMain,
    shell,
    dialog
} = require("electron");

const path = require("path");
const fs = require("fs");

function criarJanela() {
    const janela = new BrowserWindow({
        width: 1280,
        height: 800,
        minWidth: 850,
        minHeight: 600,
        title: "3Games Launcher",
        backgroundColor: "#080809",

        autoHideMenuBar: true,

        webPreferences: {
            nodeIntegration: true,
            contextIsolation: false
        }
    });

    janela.loadFile(path.join(__dirname, "index.html"));
}

/* =====================================
   ABRIR LINKS EXTERNOS
===================================== */

ipcMain.handle("abrir-link-externo", async (event, url) => {
    if (typeof url !== "string") {
        return false;
    }

    try {
        const link = new URL(url);

        if (
            link.protocol !== "https:" &&
            link.protocol !== "http:"
        ) {
            return false;
        }

        await shell.openExternal(link.href);

        return true;

    } catch (erro) {
        console.error("Erro ao abrir link:", erro);
        return false;
    }
});

/* =====================================
   SELECIONAR EXECUTÁVEL
===================================== */

ipcMain.handle("selecionar-arquivo-jogo", async (event) => {
    try {
        const resultado = await dialog.showOpenDialog(
            BrowserWindow.fromWebContents(event.sender),
            {
                title: "Selecionar executável do jogo",
                properties: ["openFile"],
                filters: [
                    {
                        name: "Executáveis do Windows",
                        extensions: ["exe"]
                    }
                ]
            }
        );

        if (resultado.canceled || !resultado.filePaths.length) {
            return {
                canceled: true
            };
        }

        const filePath = resultado.filePaths[0];

        if (!fs.existsSync(filePath)) {
            return {
                canceled: false,
                error: "O arquivo selecionado não existe."
            };
        }

        return {
            canceled: false,
            filePath
        };

    } catch (erro) {
        console.error("Erro ao selecionar arquivo:", erro);

        return {
            canceled: false,
            error: erro.message
        };
    }
});

/* =====================================
   ABRIR JOGO LOCAL
===================================== */

ipcMain.handle("abrir-jogo-local", async (event, filePath) => {
    try {
        if (typeof filePath !== "string" || !filePath.trim()) {
            return {
                success: false,
                error: "Caminho inválido."
            };
        }

        if (!path.isAbsolute(filePath)) {
            return {
                success: false,
                error: "O caminho do executável é inválido."
            };
        }

        if (path.extname(filePath).toLowerCase() !== ".exe") {
            return {
                success: false,
                error: "Selecione um executável .exe."
            };
        }

        if (!fs.existsSync(filePath)) {
            return {
                success: false,
                error: "O executável não foi encontrado. Selecione-o novamente."
            };
        }

        const resultado = await shell.openPath(filePath);

        if (resultado) {
            return {
                success: false,
                error: resultado
            };
        }

        return {
            success: true
        };

    } catch (erro) {
        console.error("Erro ao abrir jogo:", erro);

        return {
            success: false,
            error: erro.message
        };
    }
});

/* =====================================
   INICIALIZAÇÃO
===================================== */

app.whenReady().then(() => {
    criarJanela();

    app.on("activate", () => {
        if (BrowserWindow.getAllWindows().length === 0) {
            criarJanela();
        }
    });
});

app.on("window-all-closed", () => {
    if (process.platform !== "darwin") {
        app.quit();
    }
});