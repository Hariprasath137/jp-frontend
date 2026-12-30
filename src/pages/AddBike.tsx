// src/pages/AddBike.tsx
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Loader2,
  ArrowLeft,
  Plus,
  X,
  FileText,
  ImagePlus,
  Crop,
  Banknote,
  Landmark,
} from "lucide-react";
import { uploadImageToCloudinary } from "../lib/uploadImage";
import { addNewBike } from "../services/bikeService";
import DocumentEditorModal from "../components/DocumentEditorModal";
import BikeLoader from "../components/BikeLoader";
import type { Bike, BikeDocument, PaymentMode } from "../types";
import { cn } from "../lib/utils";

type ImageState = { file: File; preview: string };
type DocImageState = {
  id: string;
  file: File;
  preview: string;
  name: string;
  isEdited?: boolean;
};

export default function AddBike() {
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(false);

  const [bikeImages, setBikeImages] = useState<ImageState[]>([]);
  const [docImages, setDocImages] = useState<DocImageState[]>([]);
  const [editingDocId, setEditingDocId] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    make: "",
    model: "",
    year: "",
    regNo: "",
    kmDriven: "",
    ownershipCount: 1,
    pendingChallan: "0",
    purchasePrice: "",
    purchaseMode: "cash" as PaymentMode,
    purchaseDate: new Date().toISOString().split("T")[0],
    sellerName: "",
    sellerPhone: "",
    notes: "",
    holdAmount: "",
  });

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleMultipleBikeImages = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const files = Array.from(e.target.files);
      const newImages = files.map((file) => ({
        file,
        preview: URL.createObjectURL(file),
      }));
      setBikeImages((prev) => [...prev, ...newImages]);
      e.target.value = "";
    }
  };

  const removeBikeImage = (index: number) => {
    setBikeImages((prev) => prev.filter((_, i) => i !== index));
  };

  const handleMultipleDocs = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const files = Array.from(e.target.files);
      const newDocs: DocImageState[] = files.map((file, idx) => ({
        id: `${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 7)}`,
        file,
        preview: URL.createObjectURL(file),
        name: "",
      }));
      setDocImages((prev) => [...prev, ...newDocs]);

      if (newDocs.length === 1) {
        setEditingDocId(newDocs[0].id);
      }
      e.target.value = "";
    }
  };

  const handleDocNameChange = (docId: string, name: string) => {
    setDocImages((prev) =>
      prev.map((doc) => (doc.id === docId ? { ...doc, name } : doc))
    );
  };

  const removeDocImage = (docId: string) => {
    setDocImages((prev) => prev.filter((doc) => doc.id !== docId));
    if (editingDocId === docId) setEditingDocId(null);
  };

  const activeEditingDoc = docImages.find((d) => d.id === editingDocId) || null;

  const handleSaveEditedDoc = (editedFile: File, editedPreview: string) => {
    if (!editingDocId) return;
    setDocImages((prev) =>
      prev.map((doc) =>
        doc.id === editingDocId
          ? { ...doc, file: editedFile, preview: editedPreview, isEdited: true }
          : doc
      )
    );
    setEditingDocId(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const [uploadedBikeImages, uploadedDocs] = await Promise.all([
        Promise.all(bikeImages.map((img) => uploadImageToCloudinary(img.file))),
        Promise.all(
          docImages.map(async (doc, idx): Promise<BikeDocument> => {
            const url = await uploadImageToCloudinary(doc.file);
            return {
              id: doc.id,
              name: doc.name.trim() || `Document ${idx + 1}`,
              url,
            };
          })
        ),
      ]);

      const newBike: Omit<Bike, "id" | "createdAt"> = {
        make: formData.make,
        model: formData.model,
        year: formData.year,
        regNo: formData.regNo.toUpperCase(),
        kmDriven: Number(formData.kmDriven),
        ownershipCount: Number(formData.ownershipCount || 1),
        pendingChallan: Number(formData.pendingChallan),
        notes: formData.notes,
        holdAmount: Number(formData.holdAmount || 0),
        purchasePrice: Number(formData.purchasePrice),
        purchaseMode: formData.purchaseMode,
        purchaseDate: formData.purchaseDate,
        sellerName: formData.sellerName,
        sellerPhone: formData.sellerPhone,
        status: "in-stock",
        expenses: [],
        images: uploadedBikeImages,
        documents: uploadedDocs,
      };

      await addNewBike(newBike);
      navigate("/inventory");
    } catch (error) {
      alert("Failed to add bike. Please check your connection.");
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-full pb-16">
      {/* Header */}
      <div className="sticky top-0 z-20 bg-[#0b0d13]/90 backdrop-blur-xl border-b border-white/[0.07] px-4 py-3.5 flex items-center gap-3">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="w-9 h-9 bg-white/[0.06] hover:bg-white/[0.11] rounded-xl text-slate-300 flex items-center justify-center border border-white/10 cursor-pointer transition-all active:scale-90"
        >
          <ArrowLeft size={18} />
        </button>
        <div>
          <h1 className="font-display text-lg font-bold text-white leading-tight">
            Add New Bike
          </h1>
          <p className="text-[10px] text-orange-400 font-bold uppercase tracking-[0.2em]">
            Showroom Intake Entry
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="p-4 space-y-4">
        {/* 1. Multiple Bike Images */}
        <div className="moto-card p-4.5 rounded-[1.5rem] animate-stagger" style={{ ["--i" as string]: 0 }}>
          <div className="flex justify-between items-center mb-3">
            <h3 className="font-display text-sm font-bold text-white">Bike Photos</h3>
            <span className="text-[10px] font-bold text-orange-400 bg-orange-500/10 border border-orange-500/25 px-2 py-0.5 rounded-full uppercase tracking-wider">
              {bikeImages.length} Added
            </span>
          </div>

          <div className="flex gap-3 overflow-x-auto no-scrollbar pb-1">
            {bikeImages.map((img, idx) => (
              <div
                key={idx}
                className="relative w-24 h-24 shrink-0 rounded-2xl overflow-hidden border border-white/15 animate-in zoom-in-95"
              >
                <img
                  src={img.preview}
                  alt="bike preview"
                  className="w-full h-full object-cover"
                />
                <button
                  type="button"
                  onClick={() => removeBikeImage(idx)}
                  className="absolute top-1.5 right-1.5 w-6 h-6 bg-black/75 hover:bg-rose-500 rounded-full flex items-center justify-center text-white cursor-pointer border border-white/20 transition-colors"
                >
                  <X size={12} />
                </button>
              </div>
            ))}

            <div className="relative w-24 h-24 shrink-0 rounded-2xl border-2 border-dashed border-white/15 bg-white/[0.03] hover:bg-orange-500/[0.06] hover:border-orange-500/40 flex flex-col items-center justify-center text-slate-400 hover:text-orange-300 transition-all cursor-pointer">
              <input
                type="file"
                multiple
                accept="image/*"
                onChange={handleMultipleBikeImages}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
              />
              <ImagePlus size={22} className="mb-1" />
              <span className="text-[10px] font-bold">Add Photo</span>
            </div>
          </div>
        </div>

        {/* 2. Documents */}
        <div className="moto-card p-4.5 rounded-[1.5rem] space-y-3.5 animate-stagger" style={{ ["--i" as string]: 1 }}>
          <div className="flex justify-between items-center border-b border-white/[0.07] pb-2.5">
            <h3 className="font-display text-sm font-bold text-white">Documents</h3>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
              {docImages.length} Added
            </span>
          </div>

          {docImages.length > 0 && (
            <div className="space-y-2.5">
              {docImages.map((doc, idx) => (
                <div
                  key={doc.id}
                  className="flex items-center gap-2.5 p-2.5 rounded-2xl bg-black/30 border border-white/10 animate-in zoom-in-95"
                >
                  <button
                    type="button"
                    onClick={() => setEditingDocId(doc.id)}
                    className="relative w-13 h-13 rounded-xl overflow-hidden border border-white/15 shrink-0 bg-[#0e1017] p-0 cursor-pointer"
                    title="Crop or Mark Document"
                  >
                    <img
                      src={doc.preview}
                      alt="doc preview"
                      className="w-full h-full object-cover"
                    />
                    {doc.isEdited && (
                      <span className="absolute bottom-0 inset-x-0 bg-emerald-600/95 text-white text-[7px] font-extrabold text-center uppercase py-0.5">
                        Edited
                      </span>
                    )}
                  </button>

                  <div className="flex-1 min-w-0">
                    <label className="block text-[9px] font-bold text-slate-500 uppercase tracking-[0.18em] mb-1">
                      Document Name
                    </label>
                    <input
                      type="text"
                      value={doc.name}
                      onChange={(e) => handleDocNameChange(doc.id, e.target.value)}
                      placeholder="e.g. RC Front, Insurance, NOC..."
                      required
                      className="w-full px-3 py-2 rounded-xl moto-input text-xs font-bold"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() => setEditingDocId(doc.id)}
                    className="w-8 h-8 rounded-xl bg-sky-500/15 border border-sky-400/25 text-sky-400 flex items-center justify-center cursor-pointer shrink-0 hover:bg-sky-500/25 transition-colors"
                    title="Crop & Mark Document"
                  >
                    <Crop size={14} />
                  </button>

                  <button
                    type="button"
                    onClick={() => removeDocImage(doc.id)}
                    className="w-8 h-8 rounded-xl bg-rose-500/15 border border-rose-400/25 text-rose-400 flex items-center justify-center cursor-pointer shrink-0 hover:bg-rose-500/25 transition-colors"
                    title={`Remove Document ${idx + 1}`}
                  >
                    <X size={15} />
                  </button>
                </div>
              ))}
            </div>
          )}

          <div className="relative w-full py-4 rounded-2xl border-2 border-dashed border-white/15 bg-white/[0.025] hover:bg-orange-500/[0.05] hover:border-orange-500/40 flex flex-col items-center justify-center text-slate-400 hover:text-orange-300 transition-all cursor-pointer">
            <input
              type="file"
              multiple
              accept="image/*"
              onChange={handleMultipleDocs}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
            />
            <FileText size={21} className="mb-1" />
            <span className="text-xs font-bold text-slate-200">+ Add Document Photos</span>
            <span className="text-[10px] font-medium text-slate-500 mt-0.5">
              Tap crop icon to trim, circle or highlight
            </span>
          </div>
        </div>

        {/* 3. Vehicle Basic Details */}
        <div className="moto-card p-4.5 rounded-[1.5rem] space-y-3.5 animate-stagger" style={{ ["--i" as string]: 2 }}>
          <h3 className="font-display text-sm font-bold text-white border-b border-white/[0.07] pb-2.5">
            Vehicle Details
          </h3>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-[0.18em] mb-1.5">
                Make
              </label>
              <input
                type="text"
                name="make"
                value={formData.make}
                onChange={handleInputChange}
                placeholder="Yamaha"
                required
                className="w-full px-3.5 py-3 rounded-xl moto-input text-sm font-semibold"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-[0.18em] mb-1.5">
                Model
              </label>
              <input
                type="text"
                name="model"
                value={formData.model}
                onChange={handleInputChange}
                placeholder="FZ V3"
                required
                className="w-full px-3.5 py-3 rounded-xl moto-input text-sm font-semibold"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-[0.18em] mb-1.5">
                Reg Number
              </label>
              <input
                type="text"
                name="regNo"
                value={formData.regNo}
                onChange={handleInputChange}
                placeholder="TN 11 AB 1234"
                required
                className="w-full px-3.5 py-3 rounded-xl moto-input font-mono text-xs font-bold uppercase tracking-wider"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-[0.18em] mb-1.5">
                Year
              </label>
              <input
                type="number"
                name="year"
                value={formData.year}
                onChange={handleInputChange}
                placeholder="2021"
                required
                className="w-full px-3.5 py-3 rounded-xl moto-input text-sm font-semibold tabular-nums"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-[0.18em] mb-1.5">
                KM Driven
              </label>
              <input
                type="number"
                name="kmDriven"
                value={formData.kmDriven}
                onChange={handleInputChange}
                placeholder="15000"
                required
                className="w-full px-3.5 py-3 rounded-xl moto-input text-sm font-semibold tabular-nums"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-[0.18em] mb-1.5 text-rose-400">
                Pending Challan (₹)
              </label>
              <input
                type="number"
                name="pendingChallan"
                value={formData.pendingChallan}
                onChange={handleInputChange}
                placeholder="0"
                className="w-full px-3.5 py-3 rounded-xl bg-rose-500/[0.08] border border-rose-500/25 focus:border-rose-400 outline-none text-sm font-bold text-rose-300 tabular-nums"
              />
            </div>
          </div>

          {/* Ownership Count Selector */}
          <div>
            <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-[0.18em] mb-2">
              Ownership Count
            </label>
            <div className="grid grid-cols-5 gap-2">
              {[
                { value: 1, label: "1st" },
                { value: 2, label: "2nd" },
                { value: 3, label: "3rd" },
                { value: 4, label: "4th" },
                { value: 5, label: "5+" },
              ].map((opt) => {
                const active = formData.ownershipCount === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() =>
                      setFormData((prev) => ({ ...prev, ownershipCount: opt.value }))
                    }
                    className={cn(
                      "py-2.5 rounded-xl text-xs font-bold border cursor-pointer transition-all active:scale-95",
                      active
                        ? "btn-copper border-orange-400/50"
                        : "bg-white/[0.04] text-slate-300 border-white/10 hover:bg-white/[0.08]"
                    )}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* 4. Purchase Details */}
        <div className="moto-card p-4.5 rounded-[1.5rem] space-y-3.5 animate-stagger" style={{ ["--i" as string]: 3 }}>
          <h3 className="font-display text-sm font-bold text-white border-b border-white/[0.07] pb-2.5">
            Purchase & Seller Details
          </h3>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[10px] font-bold text-emerald-400 uppercase tracking-[0.18em] mb-1.5">
                Purchase Price (₹)
              </label>
              <input
                type="number"
                name="purchasePrice"
                value={formData.purchasePrice}
                onChange={handleInputChange}
                placeholder="₹"
                required
                className="w-full px-3.5 py-3 rounded-xl bg-emerald-500/[0.08] border border-emerald-400/25 focus:border-emerald-400 outline-none font-display text-lg font-bold text-emerald-300 tabular-nums"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-[0.18em] mb-1.5">
                Purchased Date
              </label>
              <input
                type="date"
                name="purchaseDate"
                value={formData.purchaseDate}
                onChange={handleInputChange}
                required
                className="w-full px-3.5 py-3 rounded-xl moto-input text-sm font-semibold"
              />
            </div>
            <div className="col-span-2">
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-[0.18em] mb-2">
                Purchase Mode (On Cash / Finance)
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setFormData((prev) => ({ ...prev, purchaseMode: "cash" }))
                  }
                  className={cn(
                    "py-2.5 rounded-xl text-xs font-bold border cursor-pointer transition-all flex items-center justify-center gap-1.5 active:scale-95",
                    formData.purchaseMode === "cash"
                      ? "bg-emerald-500/20 border-emerald-400/40 text-emerald-300 shadow-sm"
                      : "bg-white/[0.04] text-slate-400 border-white/10 hover:bg-white/[0.08]"
                  )}
                >
                  <Banknote size={15} /> On Cash
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setFormData((prev) => ({ ...prev, purchaseMode: "finance" }))
                  }
                  className={cn(
                    "py-2.5 rounded-xl text-xs font-bold border cursor-pointer transition-all flex items-center justify-center gap-1.5 active:scale-95",
                    formData.purchaseMode === "finance"
                      ? "bg-violet-500/20 border-violet-400/40 text-violet-300 shadow-sm"
                      : "bg-white/[0.04] text-slate-400 border-white/10 hover:bg-white/[0.08]"
                  )}
                >
                  <Landmark size={15} /> Finance
                </button>
              </div>
            </div>

            <div className="col-span-2">
              <label className="block text-[10px] font-bold text-amber-400 uppercase tracking-[0.18em] mb-1.5">
                Hold / Pending Amount (₹ Optional)
              </label>
              <input
                type="number"
                name="holdAmount"
                value={formData.holdAmount}
                onChange={handleInputChange}
                placeholder="0 (Optional)"
                className="w-full px-3.5 py-3 rounded-xl bg-amber-500/[0.08] border border-amber-400/25 focus:border-amber-400 outline-none text-sm font-bold text-amber-300 tabular-nums"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-[0.18em] mb-1.5">
                Seller Name
              </label>
              <input
                type="text"
                name="sellerName"
                value={formData.sellerName}
                onChange={handleInputChange}
                placeholder="Name"
                className="w-full px-3.5 py-3 rounded-xl moto-input text-sm font-semibold"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-[0.18em] mb-1.5">
                Seller Phone
              </label>
              <input
                type="tel"
                name="sellerPhone"
                value={formData.sellerPhone}
                onChange={handleInputChange}
                placeholder="10-digit number"
                className="w-full px-3.5 py-3 rounded-xl moto-input text-sm font-semibold tabular-nums"
              />
            </div>
          </div>
        </div>

        {/* 5. Notes Section */}
        <div className="moto-card p-4.5 rounded-[1.5rem] animate-stagger" style={{ ["--i" as string]: 4 }}>
          <h3 className="font-display text-sm font-bold text-white mb-3 border-b border-white/[0.07] pb-2.5">
            Extra Notes
          </h3>
          <textarea
            name="notes"
            value={formData.notes}
            onChange={handleInputChange}
            placeholder="Any pending works, promises made to seller, or bike condition notes..."
            rows={3}
            className="w-full px-3.5 py-3 rounded-xl moto-input text-sm font-medium resize-none"
          />
        </div>

        {/* Submit Button */}
        <button
          type="submit"
          disabled={isLoading}
          className={cn(
            "w-full py-4 rounded-2xl btn-copper font-display font-bold text-sm flex justify-center items-center gap-2 border-none cursor-pointer",
            isLoading && "opacity-70 cursor-not-allowed"
          )}
        >
          {isLoading ? (
            <>
              <Loader2 size={19} className="animate-spin" /> Uploading Data & Images...
            </>
          ) : (
            <>
              <Plus size={19} strokeWidth={2.8} /> Save Bike to Inventory
            </>
          )}
        </button>
      </form>

      <DocumentEditorModal
        isOpen={!!activeEditingDoc}
        imageSrc={activeEditingDoc?.preview || ""}
        title={activeEditingDoc?.name || "Edit Document"}
        onClose={() => setEditingDocId(null)}
        onSave={handleSaveEditedDoc}
      />

      {isLoading && (
        <BikeLoader variant="fullscreen" label="Uploading bike & photos..." />
      )}
    </div>
  );
}
