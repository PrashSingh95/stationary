package api

import (
	"net/http"
	"strings"
)

type storeSettings struct {
	Name         string `json:"name"`
	Phone        string `json:"phone"`
	DisplayPhone string `json:"displayPhone"`
	Address      string `json:"address"`
	Hours        string `json:"hours"`
}

func (s *Server) getStoreSettings(w http.ResponseWriter, r *http.Request) {
	settings, err := s.readStoreSettings(r)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "SETTINGS_QUERY_FAILED", "Could not load store details")
		return
	}
	writeJSON(w, http.StatusOK, settings)
}

func (s *Server) updateStoreSettings(w http.ResponseWriter, r *http.Request) {
	var settings storeSettings
	if err := decodeJSON(r, &settings); err != nil {
		writeError(w, http.StatusBadRequest, "INVALID_SETTINGS", "Invalid store details")
		return
	}
	settings.Name = strings.TrimSpace(settings.Name)
	settings.Phone = strings.TrimSpace(settings.Phone)
	settings.DisplayPhone = strings.TrimSpace(settings.DisplayPhone)
	settings.Address = strings.TrimSpace(settings.Address)
	settings.Hours = strings.TrimSpace(settings.Hours)
	if settings.Name == "" || settings.Phone == "" || settings.DisplayPhone == "" || settings.Address == "" || settings.Hours == "" {
		writeError(w, http.StatusBadRequest, "INVALID_SETTINGS", "All store details are required")
		return
	}

	_, err := s.db.Exec(r.Context(),
		`update store_settings set name = $1, phone = $2, display_phone = $3, address = $4, hours = $5, updated_at = now() where id = true`,
		settings.Name, settings.Phone, settings.DisplayPhone, settings.Address, settings.Hours,
	)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "SETTINGS_UPDATE_FAILED", "Could not save store details")
		return
	}
	writeJSON(w, http.StatusOK, settings)
}

func (s *Server) readStoreSettings(r *http.Request) (storeSettings, error) {
	var settings storeSettings
	err := s.db.QueryRow(r.Context(),
		`select name, phone, display_phone, address, hours from store_settings where id = true`,
	).Scan(&settings.Name, &settings.Phone, &settings.DisplayPhone, &settings.Address, &settings.Hours)
	return settings, err
}
