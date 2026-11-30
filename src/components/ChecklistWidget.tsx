"use client";

import React from "react";
import { useProgress } from "@/lib/progress-store";
import type { ChecklistItem } from "@/lib/types";

interface ChecklistWidgetProps {
  title?: string;
  items: ChecklistItem[];
}

export function ChecklistWidget({ title, items }: ChecklistWidgetProps) {
  const { progress, toggleChecklistItem } = useProgress();

  const checkedCount = items.filter((item) => Boolean(progress.checklistItems[item.id])).length;

  return (
    <div className="checklist-panel">
      <div className="checklist-head">
        <h4 className="checklist-title">{title || "Grille de contrôle"}</h4>
        <span className="mono-num" role="status">
          {checkedCount} / {items.length}
        </span>
      </div>
      <ul className="checklist-items">
        {items.map((item) => {
          const checked = Boolean(progress.checklistItems[item.id]);
          return (
            <li key={item.id} className={`checklist-row${checked ? " is-checked" : ""}`}>
              <label className="checklist-label">
                <input
                  type="checkbox"
                  className="checklist-checkbox"
                  checked={checked}
                  onChange={() => toggleChecklistItem(item.id)}
                />
                <span
                  className="checklist-text"
                  dangerouslySetInnerHTML={{ __html: item.html }}
                />
              </label>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
