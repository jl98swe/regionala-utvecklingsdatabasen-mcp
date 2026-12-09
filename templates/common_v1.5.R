# ---- Regionala utvecklingsdatabasen: gemensamma kontroller ----
# Körs endast av användaren i MONA. Servern kör aldrig denna kod.
# Verifierade registernamn används; Excel behövs inte vid körning.

# ---- Inställningar ----

# Ange mappen där skriptet finns vid export om den inte kan bestämmas
# från körningen. Välj ett eget namn på undermappen vid behov.
skript_mapp <- NA_character_
utdata_mappnamn <- "utdata"
sma_tal_metod <- "under_5"  # Alternativ: "slump_0_3" efter användarens val.
sma_tal_grans <- 5L

# ---- Paket ----

library(mikrodataR)
library(dplyr)
library(dbplyr)
library(DBI)

# ---- Hjälpfunktioner ----

# Nycklar och klassificeringar behålls som character. Gör numerisk
# konvertering uttryckligen för de mått som ska beräknas.
# Text bearbetas i hjälpkolumner; ursprungliga nycklar ändras aldrig.
text_utf8 <- function(x) iconv(x, from = "", to = "UTF-8", sub = "byte")

text_trim <- function(x) trimws(text_utf8(x))

# Övervaka kodningsbyte och kollaps när normaliserad text ska grupperas/kopplas.
text_normalisera <- function(x) {
  original <- as.character(x)
  konverterad <- text_utf8(original)
  if (any(!is.na(original) & (is.na(konverterad) | konverterad != original)))
    stop("Kodningen ändrades. Behåll original och granska innan jämförelse/gruppering.")
  normal <- toupper(trimws(konverterad))
  par <- unique(data.frame(original = original, normal = normal))
  if (anyDuplicated(par$normal)) stop("Textnormalisering slår samman olika originalvärden. Granska grupperna.")
  normal
}

# Ange bara bortfallskoder som är belagda för variabeln, t.ex. via Mikrometadata.
# Koda/konvertera mått, aldrig löpnummer. Oväntade värden stoppar beräkningen.
numeriskt <- function(x, bortfall = character()) {
  txt <- text_trim(x)
  txt[is.na(txt) | txt == "" | txt %in% bortfall] <- NA_character_
  tal <- suppressWarnings(as.numeric(txt))
  if (any(!is.na(txt) & (is.na(tal) | !is.finite(tal))))
    stop("Ogiltigt numeriskt värde. Kontrollera format och dokumenterade bortfallskoder.")
  tal
}

# ---- Dubbletthantering ----

# Nyckel = by, analysenheten väljs av anroparen. policy='exact' tar endast
# bort identiska hela rader. Övriga konflikter stoppar. Ändra prioritering här
# om en sakligt motiverad regel finns; behåll alltid hela samma källrad.
unik <- function(df, by, policy = c("stop", "exact")) {
  policy <- match.arg(policy)
  if (policy == "exact") df <- distinct(df)
  if (anyNA(df[by]) || any(vapply(df[by], function(x) any(text_trim(x) == ""), logical(1)))) {
    stop("Saknad eller tom kopplingsnyckel.")
  }
  if (anyDuplicated(df[by])) stop("Flera rader per nyckel. Bestäm analysenhet och prioritetsregel; välj inte godtyckligt första raden.")
  df
}


# ---- Hämta registerdata ----

registertabell <- function(con, vy, period, variabler,
                           registrera_steg = function(steg) invisible(NULL)) {
  registrera_steg("Lös fysiskt vynamn")
  dokumenterade_argument <- c("valt_ar", "databasvy")
  if (!all(dokumenterade_argument %in% names(formals(mikrodataR::hamta_korrekt_vynamn))))
    stop("mikrodataR avviker från dokumentationen. Kontrollera args(hamta_korrekt_vynamn) och packageVersion('mikrodataR').")
  # NULL och YYYYMM måste bekräftas för installerat paket; Rd anger inget löfte.
  fysisk_vy <- mikrodataR::hamta_korrekt_vynamn(valt_ar = period, databasvy = vy)
  if (is.null(fysisk_vy) || (is.character(fysisk_vy) &&
      (length(fysisk_vy) != 1L || is.na(fysisk_vy) || !nzchar(fysisk_vy)))) {
    stop("mikrodataR gav inget användbart fysiskt vynamn för valet.")
  }
  registrera_steg("Öppna fysisk vy")
  tab <- dplyr::tbl(con, fysisk_vy)
  registrera_steg("Kontrollera kolumner")
  saknas <- setdiff(variabler, colnames(tab))
  if (length(saknas)) stop(paste("Variabler saknas i", vy, period, ":", paste(saknas, collapse = ", ")))
  select(tab, all_of(variabler))
}

# Ställ en fråga med ett omöjligt villkor. Ingen individrad lämnar databasen.
prova_registerfraga <- function(tab) {
  collect(dplyr::filter(tab, 1L == 0L))
}

kontrollera_uttag <- function(con, krav, rapportera = FALSE, nyckel = NULL,
                              visa_tekniska_fel = FALSE) {
  force(con)
  force(nyckel)
  resultat <- lapply(krav, function(k) {
    steg <- "Lös fysiskt vynamn"
    tryCatch({
      tab <- registertabell(con, k$vy, k$period, k$variabler,
        registrera_steg = function(nytt_steg) steg <<- nytt_steg)
      steg <- "Prova SQL utan rader"
      prova_registerfraga(tab)
      nyckelavvikelse <- FALSE
      if (!is.null(nyckel)) {
        steg <- "Kontrollera kopplingsnyckel"
        # Bara ett aggregerat antal avvikande nyckelgrupper hämtas till R.
        kontroll <- tab %>%
          count(.data[[nyckel]], name = "antal_rader") %>%
          filter(is.na(.data[[nyckel]]) | .data[[nyckel]] == "" | .data$antal_rader > 1L) %>%
          summarise(antal_avvikelser = n()) %>%
          collect()
        nyckelavvikelse <- kontroll$antal_avvikelser[[1L]] > 0L
      }
      list(ok = TRUE, orsak = "", nyckelavvikelse = nyckelavvikelse)
    }, error = function(e) {
      meddelande <- conditionMessage(e)
      sqlstate <- regmatches(
        meddelande, gregexpr("\\b(?:IM[0-9]{3}|42S[0-9]{2}|08[0-9A-Z]{3}|HY[0-9A-Z]{3})\\b",
                            meddelande, perl = TRUE)
      )[[1L]]
      orsak <- if (startsWith(meddelande, "Variabler saknas i") ||
                   startsWith(meddelande, "mikrodataR avviker") ||
                   startsWith(meddelande, "mikrodataR gav inget användbart")) {
        meddelande
      } else if (length(sqlstate)) {
        paste("SQLSTATE", paste(unique(sqlstate), collapse = ", "))
      } else {
        paste("Felklass", class(e)[[1L]])
      }
      list(ok = FALSE, orsak = paste(steg, orsak, sep = " – "), originalfel = meddelande)
    })
  })
  godkand <- vapply(resultat, function(x) x$ok, logical(1))
  rader <- vapply(seq_along(krav), function(i) {
    k <- krav[[i]]
    periodtext <- if (is.null(k$period)) "NULL" else as.character(k$period)
    status <- if (!godkand[i]) {
      resultat[[i]]$orsak
    } else if (resultat[[i]]$nyckelavvikelse) {
      "Vy och kolumner OK. Granska tomma eller upprepade kopplingsnycklar."
    } else {
      "OK"
    }
    paste0(k$vy, " (", periodtext, "): ", status)
  }, character(1))
  if (rapportera || !all(godkand)) {
    cat(paste(c("==== KONTROLLRESULTAT ====", rader), collapse = "\n"), "\n", sep = "")
  }
  if (visa_tekniska_fel && !all(godkand)) {
    cat("==== TEKNISKA FEL (granska lokalt i MONA) ====\n")
    for (i in which(!godkand)) cat(rader[i], "\n", resultat[[i]]$originalfel, "\n", sep = "")
  }
  if (!all(godkand)) stop("Förhandskontrollen misslyckades. Uttaget har inte startat.", call. = FALSE)
  invisible(TRUE)
}

anslut_mona <- function(rapportera = FALSE) {
  tryCatch(mikrodataR::uppkoppling_db(), error = function(e) {
    if (rapportera) cat("==== KONTROLLRESULTAT ====\nAnslutningen till MONA misslyckades.\n")
    stop("Kontrollera mikrodataR-version och installerade ODBC-drivrutiner med odbc::odbcListDrivers().", call. = FALSE)
  })
}

hamta <- function(con, vy, period, variabler, id = NULL, chunk_size = 4000L) {
  tab <- registertabell(con, vy, period, variabler)
  if (is.null(id)) return(collect(tab) %>%
    mutate(across(everything(), as.character)))
  stopifnot(length(chunk_size) == 1L, is.finite(chunk_size), chunk_size >= 1L)
  id <- unique(as.character(id[!is.na(id)]))
  if (!length(id)) return(collect(head(tab, 0)) %>%
    mutate(across(everything(), as.character)))
  # Begränsade ID-block följer LTU-underlagets arbetssätt.
  blocks <- split(id, ceiling(seq_along(id) / chunk_size))
  bind_rows(lapply(blocks, function(ids) {
    tab %>%
    filter(.data$P1481_LopNr_PersonNr %in% ids) %>%
    collect()
  })) %>%
    mutate(across(everything(), as.character))
}



# ---- Hantering av små antal ----

# Egen implementation av slumpmetoden; ingen extern specialfunktion behövs.
# En etta blir 3 med sannolikhet 1/3, en tvåa med sannolikhet 2/3.
random_0_till_3 <- function(x) {
  if (!is.numeric(x) || any(!is.na(x) & (!is.finite(x) | x < 0 | x != trunc(x)))) {
    stop("Slumpmetoden kräver icke-negativa heltalsantal.")
  }

  resultat <- x
  for (varde in c(1, 2)) {
    positioner <- which(!is.na(x) & x == varde)
    resultat[positioner] <- sample(
      c(0, 3), length(positioner), replace = TRUE,
      prob = if (varde == 1) c(2/3, 1/3) else c(1/3, 2/3)
    )
  }

  resultat
}

# Använd bara på färdiga, ömsesidigt uteslutande antalsceller, inte individrader.
# Samma skyddade celler används för antal, total och andel; slumpa bara en gång.
# Resultatet innehåller inga ursprungliga antal eller dolda hjälpkolumner.
skydda_antal <- function(tabell, antal_kolumn = "antal", total_grupper = character(),
                         metod = sma_tal_metod, grans = sma_tal_grans) {
  metod <- match.arg(metod, c("under_5", "slump_0_3"))
  stopifnot(length(grans) == 1L, is.finite(grans), grans >= 1L)
  stopifnot(all(c(antal_kolumn, total_grupper) %in% names(tabell)))
  stopifnot(!antal_kolumn %in% total_grupper)

  x <- tabell[[antal_kolumn]]
  if (!is.numeric(x) || any(!is.na(x) & (!is.finite(x) | x < 0 | x != trunc(x)))) {
    stop("Skydda aggregerade heltalsantal; konvertera character före beräkningen.")
  }

  skydda_grupp <- function(df) {
    original <- df[[antal_kolumn]]
    publicerat <- if (metod == "under_5") {
      ifelse(!is.na(original) & original >= grans, original, NA_real_)
    } else {
      random_0_till_3(original)
    }

    # Okända originalantal ger okänd total. Helt dolda grupper visar inte noll.
    total <- if (anyNA(original) || !any(!is.na(publicerat))) {
      NA_real_
    } else {
      sum(publicerat, na.rm = TRUE)
    }
    andel <- if (!is.na(total) && total > 0) publicerat / total * 100 else rep(NA_real_, length(publicerat))

    df[[antal_kolumn]] <- as.numeric(publicerat)
    df$total_redovisad <- rep(as.numeric(total), nrow(df))
    df$andel_redovisad <- round(andel, 1L)
    df
  }

  if (!length(total_grupper)) return(skydda_grupp(dplyr::ungroup(tabell)))

  tabell %>%
    dplyr::ungroup() %>%
    dplyr::group_by(dplyr::across(dplyr::all_of(total_grupper))) %>%
    dplyr::group_modify(~ skydda_grupp(.x)) %>%
    dplyr::ungroup()
}


# ---- Harmonisering av årgångar ----

# Namn och år i planen har verifierats före generering. Inga namn gissas här.
# Bortfallskoder ska anges uttryckligen efter kontroll av variabeldefinitionen.
harmonisera_uttag <- function(tabell, kallnamn, analysnamn, ar,
                              bortfallskoder = character()) {
  stopifnot(length(kallnamn) == 1L, length(analysnamn) == 1L,
            kallnamn %in% names(tabell), length(ar) == 1L,
            is.finite(ar), ar == trunc(ar))
  if (kallnamn != analysnamn && analysnamn %in% names(tabell)) {
    stop("Analysnamnet finns redan. Kontrollera planen så att värden inte skrivs över.")
  }

  names(tabell)[names(tabell) == kallnamn] <- analysnamn
  tabell[[analysnamn]] <- numeriskt(tabell[[analysnamn]], bortfall = bortfallskoder)
  tabell$uttag_ar <- as.integer(ar)
  tabell
}
