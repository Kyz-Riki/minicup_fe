const odooUrl = window.location.protocol === "file:" ? "https://fc.valvindo.com" : "";

$(document).ready(function () {
  function configureSelect2(selector, placeholder) {
    return $(selector).select2({
      placeholder: placeholder,
      minimumInputLength: 2,
      width: "100%",
      ajax: {
        transport: function (params, success, failure) {
          authenticateOdoo(
            function (uid) {
              $.ajax({
                url: `${odooUrl}/web/dataset/call_kw/hr.employee/name_search`,
                type: "POST",
                contentType: "application/json",
                dataType: "json",
                xhrFields: { withCredentials: true },
                data: JSON.stringify({
                  jsonrpc: "2.0",
                  method: "call",
                  params: {
                    model: "hr.employee",
                    method: "name_search",
                    args: [],
                    kwargs: {
                      name: params.data.q,
                      operator: "ilike",
                      args: [],
                      limit: 10,
                      context: {
                        lang: "en_US",
                        tz: "Asia/Bangkok",
                        uid: uid,
                        allowed_company_ids: [1],
                      },
                    },
                  },
                  id: 11,
                }),
                success: function (res) {
                  if (res && res.error) {
                    console.error("Odoo name_search error:", res.error);
                    failure(res.error);
                    return;
                  }
                  const results = (res.result || []).map(([id, text]) => ({
                    id,
                    text,
                  }));
                  success({ results });
                },
                error: function (xhr, status, error) {
                  console.error("Error in name_search:", error);
                  failure(xhr);
                },
              });
            },
            function () {
              failure({ status: 401, responseText: "Authentication failed" });
            }
          );
        },
        processResults: function (data) {
          return data;
        },
      },
    });
  }

  configureSelect2("#employee_id", "-- Cari Nama Anda --");

  $("#employee_id").on("select2:open", function () {
    setTimeout(function () {
      const searchField = document.querySelector(
        ".select2-container--open .select2-search__field"
      );
      if (searchField) searchField.focus();
    }, 5);
  });

  // Otomatis centang Tenis Meja jika peserta langsung memilih grade
  $('input[name="grade_tenis_meja"]').on("change", function () {
    if ($(this).is(":checked") && !$("#tenis_meja").is(":checked")) {
      $("#tenis_meja").prop("checked", true);
    }
  });
});

function showError(message) {
  $("#successAlert").addClass("d-none").removeClass("d-block");
  $("#errorAlert").text(message).removeClass("d-none").addClass("d-block");
}

function hideAlerts() {
  $("#successAlert").addClass("d-none").removeClass("d-block");
  $("#errorAlert").addClass("d-none").removeClass("d-block").text("");
}

// Login ke Odoo
function authenticateOdoo(callback, onError) {
  $.ajax({
    url: `${odooUrl}/web/session/authenticate`,
    type: "POST",
    contentType: "application/json",
    xhrFields: { withCredentials: true },
    data: JSON.stringify({
      jsonrpc: "2.0",
      method: "call",
      params: {
        db: "erp16_test",
        login: "admin",
        password: "admin",
      },
      id: 1,
    }),
    success: function (res) {
      if (res && res.result && res.result.uid) {
        callback(res.result.uid);
      } else {
        showError("Login ke Odoo gagal.");
        if (typeof onError === "function") onError();
      }
    },
    error: function () {
      showError("Gagal koneksi ke server Odoo.");
      if (typeof onError === "function") onError();
    },
  });
}

// Submit form registrasi Mini Cup Tenis Meja
$("#regForm").submit(function (e) {
  e.preventDefault();
  hideAlerts();

  const employeeId = parseInt($("#employee_id").val(), 10);
  const tenisMeja = $('input[name="tenis_meja"]').is(":checked");
  const gradeTenisMeja = $('input[name="grade_tenis_meja"]:checked').val();

  if (!employeeId) {
    showError("Silakan cari dan pilih nama Anda terlebih dahulu.");
    return;
  }

  if (!tenisMeja) {
    showError("Silakan pilih cabang olahraga Tenis Meja.");
    return;
  }

  if (!gradeTenisMeja) {
    showError("Silakan pilih grade Tenis Meja (A+, A, B, atau C).");
    return;
  }

  const $submitBtn = $("#submitBtn");
  $submitBtn.prop("disabled", true).text("Mengirim...");

  authenticateOdoo(
    function (uid) {
      $.ajax({
        url: `${odooUrl}/web/dataset/call_kw/tournament.registration/create`,
        type: "POST",
        contentType: "application/json",
        dataType: "json",
        xhrFields: { withCredentials: true },
        data: JSON.stringify({
          jsonrpc: "2.0",
          method: "call",
          params: {
            model: "tournament.registration",
            method: "create",
            args: [
              {
                state: "registered",
                employee_id: employeeId,
                tenis_meja: true,
                grade_tenis_meja: gradeTenisMeja,
              },
            ],
            kwargs: {
              context: {
                lang: "en_US",
                tz: "Asia/Bangkok",
                uid: uid,
                allowed_company_ids: [1],
                params: {
                  action: 189,
                  model: "tournament.registration",
                  view_type: "list",
                  cids: 1,
                  menu_id: 148,
                },
              },
            },
          },
          id: 9,
        }),
        success: function (res) {
          if (res && res.error) {
            console.error("Odoo create error:", res.error);
            showError("Registrasi gagal disimpan ke Odoo.");
            return;
          }

          $("#successAlert").removeClass("d-none").addClass("d-block");
          setTimeout(function () {
            $("#successAlert").addClass("d-none").removeClass("d-block");
          }, 5000);

          $("#regForm")[0].reset();
          $("#employee_id").val(null).trigger("change");
        },
        error: function (xhr, status, error) {
          console.error(error);
          showError("Registrasi gagal. Silakan coba lagi.");
        },
        complete: function () {
          $submitBtn.prop("disabled", false).text("Submit");
        },
      });
    },
    function () {
      $submitBtn.prop("disabled", false).text("Submit");
    }
  );
});
