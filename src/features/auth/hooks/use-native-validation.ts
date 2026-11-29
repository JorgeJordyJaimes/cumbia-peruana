"use client";

import { useEffect, type RefObject } from "react";

function spokenText(node: Element): string {
  const copy = node.cloneNode(true) as Element;
  copy.querySelectorAll('[aria-hidden="true"]').forEach((element) => element.remove());
  copy.querySelectorAll('[role="img"][aria-label]').forEach((element) => {
    element.replaceWith(`${element.getAttribute("aria-label")}: `);
  });
  return (copy.textContent || "").replace(/\s+/g, " ").trim();
}

/**
 * Sincroniza el estado visual nativo `:user-invalid` con `aria-invalid` y
 * `aria-describedby`, y anuncia el error una sola vez mediante una región
 * `aria-live` compartida por el formulario.
 *
 * Basado en las guías `forms`, `validate-input-after-interaction`,
 * `accessible-error-announcement` y `required-field-feedback`.
 */
export function useNativeValidation(
  formRef: RefObject<HTMLFormElement | null>,
  enabled = true
) {
  useEffect(() => {
    const form = formRef.current;
    if (!form || !enabled) return;

    const announcer = document.createElement("div");
    announcer.setAttribute("aria-live", "polite");
    announcer.className = "sr-only";
    document.body.append(announcer);

    let announceTimer: ReturnType<typeof setTimeout> | undefined;
    let announcedField: HTMLElement | null = null;
    const flagged = new WeakSet<HTMLElement>();
    const announced = new WeakSet<HTMLElement>();

    const linkError = (element: HTMLElement, shown: boolean) => {
      const errorId = element.dataset.error;
      if (!errorId) return;

      const ids = (element.getAttribute("aria-describedby") || "")
        .split(/\s+/)
        .filter((id) => id && id !== errorId);

      if (shown) ids.push(errorId);

      if (ids.length > 0) {
        element.setAttribute("aria-describedby", ids.join(" "));
      } else {
        element.removeAttribute("aria-describedby");
      }
    };

    const announceError = (element: HTMLElement) => {
      const error = document.getElementById(element.dataset.error || "");
      if (!error) return;

      const labelNode = (element as HTMLInputElement).labels?.[0];
      const label = labelNode ? `${spokenText(labelNode)}: ` : "";

      clearTimeout(announceTimer);
      announcer.textContent = "";
      announcedField = element;

      announceTimer = setTimeout(() => {
        announcer.textContent = label + spokenText(error);
      }, 500);
    };

    const syncAria = (element: Element, announce = false) => {
      if (!(element instanceof HTMLElement)) return;
      if (!element.matches("input, select, textarea")) return;

      const invalid = element.matches(":user-invalid");

      if (invalid) {
        if (announce && !announced.has(element)) {
          announceError(element);
          announced.add(element);
        }
        element.setAttribute("aria-invalid", "true");
        linkError(element, true);
        flagged.add(element);
        return;
      }

      if (flagged.has(element) || element.getAttribute("aria-invalid") !== "true") {
        element.setAttribute("aria-invalid", "false");
        linkError(element, false);
        flagged.delete(element);
        announced.delete(element);

        if (announcedField === element) {
          clearTimeout(announceTimer);
          announcer.textContent = "";
        }
      }
    };

    const fields = () =>
      Array.from(form.querySelectorAll<HTMLElement>("input, select, textarea"));

    fields().forEach((element) => syncAria(element));

    const handleBlur = (event: Event) => syncAria(event.target as Element, true);
    const handleInput = (event: Event) => {
      const target = event.target as Element;
      if (target instanceof HTMLElement && target.hasAttribute("aria-invalid")) {
        syncAria(target);
      }
    };
    const handleChange = (event: Event) => syncAria(event.target as Element, true);
    const handleInvalid = (event: Event) => {
      const target = event.target as HTMLElement;
      announced.add(target);
      syncAria(target);
    };
    const handleReset = () => {
      setTimeout(() => fields().forEach((element) => syncAria(element)), 0);
    };

    form.addEventListener("blur", handleBlur, true);
    form.addEventListener("input", handleInput);
    form.addEventListener("change", handleChange, true);
    form.addEventListener("invalid", handleInvalid, true);
    form.addEventListener("reset", handleReset, true);

    return () => {
      form.removeEventListener("blur", handleBlur, true);
      form.removeEventListener("input", handleInput);
      form.removeEventListener("change", handleChange, true);
      form.removeEventListener("invalid", handleInvalid, true);
      form.removeEventListener("reset", handleReset, true);
      clearTimeout(announceTimer);
      announcer.remove();
    };
  }, [enabled, formRef]);
}
