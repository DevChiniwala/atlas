// Package connections stores non-secret connector metadata outside tracked files.
package connections

import (
	"encoding/json"
	"errors"
	"net/url"
	"os"
	"path/filepath"
	"strings"
	"time"
)

var ErrEndpoint = errors.New("endpoint must use HTTPS (or explicit loopback HTTP) without credentials, query or fragment")

func Endpoint(raw string) (string, error) {
	if len(raw) == 0 || len(raw) > 4096 || strings.TrimSpace(raw) != raw || strings.ContainsAny(raw, "\x00\r\n#") {
		return "", ErrEndpoint
	}
	u, err := url.Parse(raw)
	if err != nil || u.User != nil || u.Host == "" || u.Opaque != "" || u.RawQuery != "" || u.ForceQuery || u.Fragment != "" {
		return "", ErrEndpoint
	}
	u.Scheme = strings.ToLower(u.Scheme)
	u.Host = strings.ToLower(u.Host)
	loopback := u.Hostname() == "localhost" || u.Hostname() == "127.0.0.1" || u.Hostname() == "::1"
	if u.Scheme != "https" && !(u.Scheme == "http" && loopback) {
		return "", ErrEndpoint
	}
	return u.String(), nil
}

type OpenCrawl struct {
	Version   int    `json:"version"`
	Endpoint  string `json:"endpoint"`
	Status    string `json:"status"`
	CheckedAt string `json:"checked_at"`
}

// directory refuses repository-controlled links instead of following them.
func directory(common string, create bool) (string, error) {
	base := common
	for _, part := range []string{"atlas", "connections"} {
		base = filepath.Join(base, part)
		if create {
			if err := os.Mkdir(base, 0700); err != nil && !os.IsExist(err) {
				return "", err
			}
		}
		info, err := os.Lstat(base)
		if err != nil {
			return "", err
		}
		if !info.IsDir() || info.Mode()&os.ModeSymlink != 0 {
			return "", errors.New("connector state directory must not be a symlink or reparse point")
		}
	}
	return base, nil
}

func Read(common string) (OpenCrawl, error) {
	var c OpenCrawl
	dir, err := directory(common, false)
	if err != nil {
		return c, err
	}
	file := filepath.Join(dir, "opencrawl.json")
	info, err := os.Lstat(file)
	if err != nil {
		return c, err
	}
	if !info.Mode().IsRegular() || info.Size() > 65536 {
		return c, errors.New("invalid connector state file")
	}
	b, err := os.ReadFile(file)
	if err != nil {
		return c, err
	}
	if json.Unmarshal(b, &c) != nil || c.Version != 1 || c.Status != "verified" {
		return OpenCrawl{}, errors.New("invalid connector state")
	}
	endpoint, err := Endpoint(c.Endpoint)
	if err != nil {
		return OpenCrawl{}, err
	}
	if _, err = time.Parse(time.RFC3339, c.CheckedAt); err != nil {
		return OpenCrawl{}, errors.New("invalid connector timestamp")
	}
	c.Endpoint = endpoint
	return c, nil
}

func Save(common, endpoint string) error {
	canonical, err := Endpoint(endpoint)
	if err != nil {
		return err
	}
	dir, err := directory(common, true)
	if err != nil {
		return err
	}
	file := filepath.Join(dir, "opencrawl.json")
	if info, e := os.Lstat(file); e == nil && !info.Mode().IsRegular() {
		return errors.New("connector state file must be regular")
	} else if e != nil && !os.IsNotExist(e) {
		return e
	}
	b, _ := json.Marshal(OpenCrawl{1, canonical, "verified", time.Now().UTC().Format(time.RFC3339)})
	f, err := os.CreateTemp(dir, ".opencrawl-*")
	if err != nil {
		return err
	}
	defer os.Remove(f.Name())
	if _, err = f.Write(b); err == nil {
		err = f.Sync()
	}
	closed := f.Close()
	if err != nil {
		return err
	}
	if closed != nil {
		return closed
	}
	return os.Rename(f.Name(), file)
}
