"use client";

import React, { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { DashboardWorkspaceData } from "@/types";
import {
  deleteProductAction,
  deleteRecipeItemAction,
  upsertProductAction,
  upsertRecipeItemAction,
} from "@/app/actions/scm";

interface RecipesViewProps {
  workspace: DashboardWorkspaceData;
}

export const RecipesView: React.FC<RecipesViewProps> = ({ workspace }) => {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [mode, setMode] = useState<"none" | "product" | "recipe">("none");
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [feedback, setFeedback] = useState<string | null>(null);

  const [sku, setSku] = useState("");
  const [name, setName] = useState("");
  const [variant, setVariant] = useState("12oz Transparent Cup");
  const [cupSize, setCupSize] = useState("12oz");
  const [categoryTag, setCategoryTag] = useState("Seasonal Cup");
  const [unitPrice, setUnitPrice] = useState("135");

  const [productId, setProductId] = useState(workspace.products[0]?.id ?? "");
  const [materialId, setMaterialId] = useState(workspace.materials[0]?.id ?? "");
  const [qtyPerCup, setQtyPerCup] = useState("0.04");
  const [notes, setNotes] = useState("");

  const canManage = ["Owner / Demand Planner", "Administrator"].includes(
    workspace.currentUser.role
  );

  const q = searchQuery.trim().toLowerCase();
  const filteredRecipes = workspace.recipes.filter((g) => {
    if (!q) return true;
    return (
      g.product.name.toLowerCase().includes(q) ||
      g.product.sku.toLowerCase().includes(q) ||
      g.items.some((i) => i.materialName.toLowerCase().includes(q))
    );
  });

  const openNewProduct = () => {
    setEditingProductId(null);
    setSku("");
    setName("");
    setVariant("12oz Transparent Cup");
    setCupSize("12oz");
    setCategoryTag("Seasonal Cup");
    setUnitPrice("135");
    setMode((m) => (m === "product" && !editingProductId ? "none" : "product"));
  };

  const openEditProduct = (p: DashboardWorkspaceData["products"][number]) => {
    setEditingProductId(p.id);
    setSku(p.sku);
    setName(p.name);
    setVariant(p.variant);
    setCupSize(p.cupSize);
    setCategoryTag(p.categoryTag);
    setUnitPrice(String(p.unitPrice));
    setMode("product");
    setFeedback(null);
  };

  const handleSaveProduct = (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    startTransition(async () => {
      const res = await upsertProductAction({
        id: editingProductId ?? undefined,
        sku,
        name,
        variant,
        cupSize,
        categoryTag,
        unitPrice: Number(unitPrice),
      });
      if (!res.ok) {
        setFeedback(res.error ?? "Failed to save product.");
        return;
      }
      setMode("none");
      setEditingProductId(null);
      setSku("");
      setName("");
      setFeedback(editingProductId ? "Product updated." : "Product saved.");
      router.refresh();
    });
  };

  const handleDeleteProduct = (id: string, prodName: string) => {
    if (!window.confirm(`Delete product ${prodName}? Products linked to orders cannot be removed.`)) {
      return;
    }
    setFeedback(null);
    startTransition(async () => {
      const res = await deleteProductAction(id);
      setFeedback(res.ok ? "Product deleted." : res.error ?? "Delete failed.");
      router.refresh();
    });
  };

  const activeProductId = workspace.products.some((p) => p.id === productId)
    ? productId
    : workspace.products[0]?.id ?? "";
  const activeMaterialId = workspace.materials.some((m) => m.id === materialId)
    ? materialId
    : workspace.materials[0]?.id ?? "";

  const handleSaveRecipe = (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    startTransition(async () => {
      const res = await upsertRecipeItemAction({
        productId: activeProductId,
        materialId: activeMaterialId,
        qtyPerCup: Number(qtyPerCup),
        notes,
      });
      if (!res.ok) {
        setFeedback(res.error ?? "Failed to update BOM item.");
        return;
      }
      setMode("none");
      setNotes("");
      setFeedback("Recipe BOM updated.");
      router.refresh();
    });
  };

  const handleDeleteBom = (id: string) => {
    setFeedback(null);
    startTransition(async () => {
      const res = await deleteRecipeItemAction(id);
      setFeedback(res.ok ? "BOM line removed." : res.error ?? "Delete failed.");
      router.refresh();
    });
  };

  return (
    <div className="module-view-card">
      <div className="module-header-bar">
        <div className="module-header-titles">
          <h2 className="module-header-title">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--color-berry)" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1-2.5-2.5Z" />
              <path d="M7 7h9" />
              <path d="M7 11h9" />
              <path d="M7 15h5" />
            </svg>
            Recipes &amp; Menu
          </h2>
          <span className="module-header-subtitle">
            Products and exact ingredients used per cup
          </span>
        </div>

        <div className="module-header-actions" style={{ flexWrap: "wrap" }}>
          <input
            type="search"
            className="module-search-input"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search product or material..."
            aria-label="Search products and recipes"
            style={{ width: "190px" }}
          />
          {canManage && (
            <>
              <button
                type="button"
                className="btn-cancel"
                onClick={() => setMode((m) => (m === "recipe" ? "none" : "recipe"))}
              >
                {mode === "recipe" ? "Close" : "+ Map Recipe Material"}
              </button>
              <button
                type="button"
                className="mode-toggle-btn"
                onClick={openNewProduct}
              >
                {mode === "product" && !editingProductId ? "Cancel" : "+ New Product"}
              </button>
            </>
          )}
        </div>
      </div>

      {(feedback || mode !== "none") && (
        <div className="module-content-body module-list-stack" style={{ borderBottom: "1px solid var(--border-hairline)", borderRadius: 0 }}>
          {feedback && <div className="inline-feedback-banner">{feedback}</div>}

          {mode === "product" && (
            <form onSubmit={handleSaveProduct} className="inline-crud-card">
              <div className="inline-crud-grid">
                <div className="auth-field"><label htmlFor="p-sku">SKU</label><input id="p-sku" value={sku} onChange={(e) => setSku(e.target.value)} required placeholder="BB-MATCHA-12" /></div>
                <div className="auth-field"><label htmlFor="p-name">Product Name</label><input id="p-name" value={name} onChange={(e) => setName(e.target.value)} required /></div>
                <div className="auth-field"><label htmlFor="p-var">Variant</label><input id="p-var" value={variant} onChange={(e) => setVariant(e.target.value)} required /></div>
                <div className="auth-field"><label htmlFor="p-size">Cup Size</label><input id="p-size" value={cupSize} onChange={(e) => setCupSize(e.target.value)} required /></div>
                <div className="auth-field"><label htmlFor="p-tag">Category Tag</label><input id="p-tag" value={categoryTag} onChange={(e) => setCategoryTag(e.target.value)} required /></div>
                <div className="auth-field"><label htmlFor="p-price">Unit Price (&#8369;)</label><input id="p-price" type="number" min={0} step="0.01" value={unitPrice} onChange={(e) => setUnitPrice(e.target.value)} required /></div>
              </div>
              <div className="inline-crud-actions">
                {editingProductId && (
                  <button
                    type="button"
                    className="btn-cancel"
                    onClick={() => {
                      setEditingProductId(null);
                      setMode("none");
                    }}
                  >
                    Cancel Edit
                  </button>
                )}
                <button type="submit" className="modal-primary-btn" disabled={isPending}>
                  {editingProductId ? "Update Product" : "Save Product"}
                </button>
              </div>
            </form>
          )}

          {mode === "recipe" && (
            <form onSubmit={handleSaveRecipe} className="inline-crud-card">
              <div className="inline-crud-grid">
                <div className="auth-field">
                  <label htmlFor="r-prod">Dessert Product</label>
                  <select id="r-prod" value={activeProductId} onChange={(e) => setProductId(e.target.value)} required>
                    {workspace.products.map((p) => (
                      <option key={p.id} value={p.id}>{p.name}</option>
                    ))}
                  </select>
                </div>
                <div className="auth-field">
                  <label htmlFor="r-mat">Material</label>
                  <select id="r-mat" value={activeMaterialId} onChange={(e) => setMaterialId(e.target.value)} required>
                    {workspace.materials.map((m) => (
                      <option key={m.id} value={m.id}>{m.name} ({m.unit})</option>
                    ))}
                  </select>
                </div>
                <div className="auth-field">
                  <label htmlFor="r-qty">Qty Per Cup (base unit)</label>
                  <input id="r-qty" type="number" min={0.0001} step="0.0001" value={qtyPerCup} onChange={(e) => setQtyPerCup(e.target.value)} required />
                </div>
                <div className="auth-field">
                  <label htmlFor="r-note">Prep Note</label>
                  <input id="r-note" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="e.g. 40g crushed graham" />
                </div>
              </div>
              <div className="inline-crud-actions">
                <button type="submit" className="modal-primary-btn" disabled={isPending}>Save BOM Rule</button>
              </div>
            </form>
          )}
        </div>
      )}

      <div className="recipes-grid">
        {filteredRecipes.map((group) => (
          <div key={group.product.id} className="recipe-bom-card">
            <div className="recipe-card-top">
              <div>
                <h3 className="recipe-title-h3">{group.product.name}</h3>
                <span style={{ fontSize: "11.5px", color: "var(--color-berry)", fontWeight: 600 }}>
                  {group.product.sku} &bull; {group.product.variant}
                </span>
              </div>
              <div className="row-actions-wrap">
                <span className="status-pill status-instock">{group.marginPercent}% Margin</span>
                {canManage && (
                  <>
                    <button
                      type="button"
                      className="mini-action-btn"
                      disabled={isPending}
                      onClick={() => openEditProduct(group.product)}
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      className="mini-action-btn"
                      disabled={isPending}
                      onClick={() => handleDeleteProduct(group.product.id, group.product.name)}
                    >
                      Delete
                    </button>
                  </>
                )}
              </div>
            </div>

            <div className="recipe-pricing-strip">
              <div>
                <span className="pricing-metric-label">Retail Price</span>
                <div className="pricing-metric-val">&#8369;{group.product.unitPrice.toFixed(2)}</div>
              </div>
              <div>
                <span className="pricing-metric-label">BOM Cost</span>
                <div className="pricing-metric-val" style={{ color: "var(--ink-primary)" }}>
                  &#8369;{group.estimatedCost.toFixed(2)}
                </div>
              </div>
              <div>
                <span className="pricing-metric-label">Gross Margin</span>
                <div className="pricing-metric-val" style={{ color: "var(--semantic-emerald)" }}>
                  {group.marginPercent}%
                </div>
              </div>
            </div>

            <div className="table-wrapper">
              <table className="forecast-table" style={{ fontSize: "12px" }} aria-label={`BOM for ${group.product.name}`}>
                <thead>
                  <tr>
                    <th>Material</th>
                    <th className="col-metric">Qty/Cup</th>
                    <th className="col-metric">Subtotal</th>
                    {canManage && <th />}
                  </tr>
                </thead>
                <tbody>
                  {group.items.map((mat) => (
                    <tr key={mat.id}>
                      <td>
                        <strong>{mat.materialName}</strong>
                        {mat.notes && <div style={{ fontSize: "11px", color: "var(--ink-muted)" }}>{mat.notes}</div>}
                      </td>
                      <td className="metric-cell-value tabular-figure">{mat.qtyPerCup} {mat.materialUnit}</td>
                      <td className="metric-cell-value tabular-figure">&#8369;{mat.subtotal.toFixed(2)}</td>
                      {canManage && (
                        <td>
                          <button
                            type="button"
                            className="mini-action-btn"
                            disabled={isPending}
                            onClick={() => handleDeleteBom(mat.id)}
                          >
                            Remove
                          </button>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
