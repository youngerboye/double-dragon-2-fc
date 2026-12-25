//go:build windows

package main

import (
	"embed"
	"fmt"
	"io/fs"
	"net"
	"net/http"
	"os"
	"path/filepath"

	"github.com/jchv/go-webview2"
)

//go:embed all:dist
var embeddedDist embed.FS

func main() {
	subFS, err := fs.Sub(embeddedDist, "dist")
	if err != nil {
		panic(err)
	}

	// Prefer a stable local port so localStorage HI-SCORE persists across launches;
	// fall back to any available ephemeral port if already occupied.
	ln, err := net.Listen("tcp", "127.0.0.1:18989")
	if err != nil {
		ln, err = net.Listen("tcp", "127.0.0.1:0")
		if err != nil {
			panic(err)
		}
	}
	defer ln.Close()

	srv := &http.Server{Handler: http.FileServer(http.FS(subFS))}
	go func() {
		_ = srv.Serve(ln)
	}()

	dataDir := ""
	if appData, err := os.UserConfigDir(); err == nil && appData != "" {
		dataDir = filepath.Join(appData, "DoubleDragon2FC")
		_ = os.MkdirAll(dataDir, 0o755)
	}

	w := webview2.NewWithOptions(webview2.WebViewOptions{
		Debug:     false,
		AutoFocus: true,
		DataPath:  dataDir,
		WindowOptions: webview2.WindowOptions{
			Title:  "双截龙 II：复仇 — FC 9关单人终极版 v5.0",
			Width:  1220,
			Height: 760,
			Center: true,
		},
	})
	if w == nil {
		panic("Failed to initialize Windows WebView2 runtime.")
	}
	defer w.Destroy()

	w.SetSize(1220, 760, webview2.HintNone)
	w.Navigate(fmt.Sprintf("http://%s/", ln.Addr().String()))
	w.Run()
}
