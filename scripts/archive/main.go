package main

import (
	"archive/tar"
	"archive/zip"
	"compress/gzip"
	"errors"
	"flag"
	"fmt"
	"io"
	"io/fs"
	"os"
	"path/filepath"
	"strings"
	"time"
)

// writeArchive accepts only regular files in an explicitly staged directory.
// Fixed metadata and lexical ordering make the same payload reproducible.
func writeArchive(source, output, format string) (err error) {
	if format != "zip" && format != "tar.gz" {
		return errors.New("unsupported archive format")
	}
	root, err := filepath.Abs(source)
	if err != nil {
		return err
	}
	info, err := os.Lstat(root)
	if err != nil {
		return err
	}
	if !info.IsDir() || info.Mode()&os.ModeSymlink != 0 {
		return errors.New("source must be a real directory")
	}
	destination, err := filepath.Abs(output)
	if err != nil {
		return err
	}
	if rel, e := filepath.Rel(root, destination); e == nil && rel != ".." && !strings.HasPrefix(rel, ".."+string(filepath.Separator)) {
		return errors.New("output must be outside source")
	}
	if _, e := os.Lstat(destination); !errors.Is(e, os.ErrNotExist) {
		return errors.New("output already exists or is inaccessible")
	}
	tmp, err := os.CreateTemp(filepath.Dir(destination), ".atlas-archive-*")
	if err != nil {
		return err
	}
	defer func() { tmp.Close(); os.Remove(tmp.Name()) }()
	var zw *zip.Writer
	var tw *tar.Writer
	var gz *gzip.Writer
	if format == "zip" {
		zw = zip.NewWriter(tmp)
	} else {
		gz = gzip.NewWriter(tmp)
		tw = tar.NewWriter(gz)
	}
	epoch := time.Date(1980, 1, 1, 0, 0, 0, 0, time.UTC)
	err = filepath.WalkDir(root, func(file string, entry fs.DirEntry, walkErr error) error {
		if walkErr != nil {
			return walkErr
		}
		if file == root {
			return nil
		}
		details, e := entry.Info()
		if e != nil {
			return e
		}
		if details.Mode()&os.ModeSymlink != 0 {
			return errors.New("symlinks are not allowed in package payload")
		}
		if entry.IsDir() {
			return nil
		}
		if !details.Mode().IsRegular() {
			return errors.New("only regular package files are allowed")
		}
		rel, e := filepath.Rel(root, file)
		if e != nil {
			return e
		}
		name := filepath.ToSlash(rel)
		if !fs.ValidPath(name) {
			return errors.New("invalid package path")
		}
		mode := int64(0644)
		if name == "bin/atlas" || name == "bin/atlas.exe" {
			mode = 0755
		}
		var writer io.Writer
		if zw != nil {
			h := &zip.FileHeader{Name: name, Method: zip.Deflate}
			h.SetMode(fs.FileMode(mode))
			h.SetModTime(epoch)
			writer, e = zw.CreateHeader(h)
		} else {
			e = tw.WriteHeader(&tar.Header{Name: name, Mode: mode, Size: details.Size(), ModTime: epoch, Typeflag: tar.TypeReg, Format: tar.FormatPAX})
			writer = tw
		}
		if e != nil {
			return e
		}
		input, e := os.Open(file)
		if e != nil {
			return e
		}
		n, e := io.Copy(writer, input)
		closeErr := input.Close()
		if e != nil {
			return e
		}
		if n != details.Size() {
			return errors.New("package input changed during archive creation")
		}
		return closeErr
	})
	if err != nil {
		return err
	}
	if zw != nil {
		if err = zw.Close(); err != nil {
			return err
		}
	} else {
		if err = tw.Close(); err != nil {
			return err
		}
		if err = gz.Close(); err != nil {
			return err
		}
	}
	if err = tmp.Sync(); err != nil {
		return err
	}
	if err = tmp.Close(); err != nil {
		return err
	}
	return os.Rename(tmp.Name(), destination)
}
func main() {
	source := flag.String("source", "", "staged source directory")
	output := flag.String("output", "", "output archive")
	format := flag.String("format", "", "zip or tar.gz")
	flag.Parse()
	if *source == "" || *output == "" || flag.NArg() != 0 {
		fmt.Fprintln(os.Stderr, "source, output and format are required")
		os.Exit(2)
	}
	if err := writeArchive(*source, *output, *format); err != nil {
		fmt.Fprintln(os.Stderr, err)
		os.Exit(1)
	}
}
