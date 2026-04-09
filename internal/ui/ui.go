package ui

import (
	"embed"
	"io/fs"
	"net/http"
)

//go:embed dist/*
var content embed.FS

// Handler returns an HTTP handler for the embedded UI files.
func Handler() http.Handler {
	f, err := fs.Sub(content, "dist")
	if err != nil {
		panic(err)
	}

	return http.FileServer(http.FS(f))
}
