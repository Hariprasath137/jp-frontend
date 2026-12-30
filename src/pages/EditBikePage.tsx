// src/pages/EditBikePage.tsx
import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  Loader2,
  ArrowLeft,
  Save,
  IndianRupee,
  ImagePlus,
  X,
  CheckCircle,
  FileText,
  Crop,
  User,
  Phone,
  MapPin,
  Banknote,
  Landmark,
} from "lucide-react";
import { getBikeById, updateBike } from "../services/bikeService";
import { uploadImageToCloudinary } from "../lib/uploadImage";
import DocumentEditorModal from "../components/DocumentEditorModal";
import BikeLoader from "../components/BikeLoader";
import { cn } from "../lib/utils";
import type { Bike, BikeDocument, PaymentMode } from "../types";

type EditableExistingDoc = BikeDocument & {
  editedFile?: File;
  previewUrl?: string;
};

type NewDocItem = {
  id: string;
  file: File;
  preview: string;
  name: string;
  isEdited?: boolean;
};

type EditingTarget = {
  kind: "existing" | "new" | "existingBuyer" | "newBuyer";
  id: string;
} | null;

const extractExistingDocuments = (data: Bike): EditableExistingDoc[] => {
  if (Array.isArray(data.documents)) return data.documents;
  const legacyDocs: EditableExistingDoc[] = [];
  if (data.rcFrontUrl)
    legacyDocs.push({ id: "legacy-rc-front", name: "RC Front", url: data.rcFrontUrl });
  if (data.rcBackUrl)
    legacyDocs.push({ id: "legacy-rc-back", name: "RC Back", url: data.rcBackUrl });
  if (data.insuranceUrl)
    legacyDocs.push({ id: "legacy-insurance", name: "Insurance", url: data.insuranceUrl });
  if (data.sellerIdProofUrl)
    legacyDocs.push({ id: "legacy-seller-id", name: "Seller ID", url: data.sellerIdProofUrl });
  return legacyDocs;
};

const extractBuyerDocuments = (data: Bike): EditableExistingDoc[] => {
  if (!data.customer) return [];
  if (Array.isArray(data.customer.documents)) return data.customer.documents;
  if (data.customer.idProofUrl) {
    return [{ id: "legacy-buyer-id", name: "Buyer ID", url: data.customer.idProofUrl }];
  }
  return [];
};

export default function EditBikePage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState<Partial<Bike>>({});

  const [existingImages, setExistingImages] = useState<string[]>([]);
  const [newImages, setNewImages] = useState<{ file: File; preview: string }[]>([]);

  const [existingDocs, setExistingDocs] = useState<EditableExistingDoc[]>([]);
  const [newDocs, setNewDocs] = useState<NewDocItem[]>([]);

  const [buyerName, setBuyerName] = useState("");
  const [buyerPhone, setBuyerPhone] = useState("");
  const [buyerAddress, setBuyerAddress] = useState("");
  const [existingBuyerDocs, setExistingBuyerDocs] = useState<EditableExistingDoc[]>([]);
  const [newBuyerDocs, setNewBuyerDocs] = useState<NewDocItem[]>([]);

  const [editingTarget, setEditingTarget] = useState<EditingTarget>(null);

  useEffect(() => {
    if (id) {
      getBikeById(id).then((data) => {
        if (data) {
          setFormData(data);
          setExistingImages(data.images || []);
          setExistingDocs(extractExistingDocuments(data));
          if (data.customer) {
            setBuyerName(data.customer.name || "");
            setBuyerPhone(data.customer.phone || "");
            setBuyerAddress(data.customer.address || "");
            setExistingBuyerDocs(extractBuyerDocuments(data));
          }
        }
        setLoading(false);
      });
    }
  }, [id]);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value, type } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === "number" && name !== "year" ? Number(value) : value,
    }));
  };

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const filesArray = Array.from(e.target.files);
      const newImagesData = filesArray.map((file) => ({
        file,
        preview: URL.createObjectURL(file),
      }));
      setNewImages((prev) => [...prev, ...newImagesData]);
      e.target.value = "";
    }
  };

  const removeExistingImage = (indexToRemove: number) => {
    setExistingImages((prev) => prev.filter((_, index) => index !== indexToRemove));
  };

  const removeNewImage = (indexToRemove: number) => {
    setNewImages((prev) => prev.filter((_, index) => index !== indexToRemove));
  };

  const handleAddDocs = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const filesArray = Array.from(e.target.files);
      const added: NewDocItem[] = filesArray.map((file, idx) => ({
        id: `${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 7)}`,
        file,
        preview: URL.createObjectURL(file),
        name: "",
      }));
      setNewDocs((prev) => [...prev, ...added]);
      if (added.length === 1) {
        setEditingTarget({ kind: "new", id: added[0].id });
      }
      e.target.value = "";
    }
  };

  const renameExistingDoc = (docId: string, name: string) => {
    setExistingDocs((prev) => prev.map((d) => (d.id === docId ? { ...d, name } : d)));
  };

  const removeExistingDoc = (docId: string) => {
    setExistingDocs((prev) => prev.filter((d) => d.id !== docId));
    if (editingTarget?.kind === "existing" && editingTarget.id === docId) {
      setEditingTarget(null);
    }
  };

  const renameNewDoc = (docId: string, name: string) => {
    setNewDocs((prev) => prev.map((d) => (d.id === docId ? { ...d, name } : d)));
  };

  const removeNewDoc = (docId: string) => {
    setNewDocs((prev) => prev.filter((d) => d.id !== docId));
    if (editingTarget?.kind === "new" && editingTarget.id === docId) {
      setEditingTarget(null);
    }
  };

  const handleAddBuyerDocs = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const filesArray = Array.from(e.target.files);
      const added: NewDocItem[] = filesArray.map((file, idx) => ({
        id: `${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 7)}`,
        file,
        preview: URL.createObjectURL(file),
        name: "",
      }));
      setNewBuyerDocs((prev) => [...prev, ...added]);
      if (added.length === 1) {
        setEditingTarget({ kind: "newBuyer", id: added[0].id });
      }
      e.target.value = "";
    }
  };

  const renameExistingBuyerDoc = (docId: string, name: string) => {
    setExistingBuyerDocs((prev) => prev.map((d) => (d.id === docId ? { ...d, name } : d)));
  };

  const removeExistingBuyerDoc = (docId: string) => {
    setExistingBuyerDocs((prev) => prev.filter((d) => d.id !== docId));
    if (editingTarget?.kind === "existingBuyer" && editingTarget.id === docId) {
      setEditingTarget(null);
    }
  };

  const renameNewBuyerDoc = (docId: string, name: string) => {
    setNewBuyerDocs((prev) => prev.map((d) => (d.id === docId ? { ...d, name } : d)));
  };

  const removeNewBuyerDoc = (docId: string) => {
    setNewBuyerDocs((prev) => prev.filter((d) => d.id !== docId));
    if (editingTarget?.kind === "newBuyer" && editingTarget.id === docId) {
      setEditingTarget(null);
    }
  };

  const activeEditorDoc = (() => {
    if (!editingTarget) return null;
    if (editingTarget.kind === "existing") {
      const found = existingDocs.find((d) => d.id === editingTarget.id);
      return found
        ? { src: found.previewUrl || found.url, title: found.name || "Edit Document" }
        : null;
    }
    if (editingTarget.kind === "new") {
      const found = newDocs.find((d) => d.id === editingTarget.id);
      return found ? { src: found.preview, title: found.name || "Edit Document" } : null;
    }
    if (editingTarget.kind === "existingBuyer") {
      const found = existingBuyerDocs.find((d) => d.id === editingTarget.id);
      return found
        ? { src: found.previewUrl || found.url, title: found.name || "Edit Buyer Doc" }
        : null;
    }
    const found = newBuyerDocs.find((d) => d.id === editingTarget.id);
    return found ? { src: found.preview, title: found.name || "Edit Buyer Doc" } : null;
  })();

  const handleSaveEditedDoc = (editedFile: File, editedPreview: string) => {
    if (!editingTarget) return;
    if (editingTarget.kind === "existing") {
      setExistingDocs((prev) =>
        prev.map((d) =>
          d.id === editingTarget.id ? { ...d, editedFile, previewUrl: editedPreview } : d
        )
      );
    } else if (editingTarget.kind === "new") {
      setNewDocs((prev) =>
        prev.map((d) =>
          d.id === editingTarget.id
            ? { ...d, file: editedFile, preview: editedPreview, isEdited: true }
            : d
        )
      );
    } else if (editingTarget.kind === "existingBuyer") {
      setExistingBuyerDocs((prev) =>
        prev.map((d) =>
          d.id === editingTarget.id ? { ...d, editedFile, previewUrl: editedPreview } : d
        )
      );
    } else {
      setNewBuyerDocs((prev) =>
        prev.map((d) =>
          d.id === editingTarget.id
            ? { ...d, file: editedFile, preview: editedPreview, isEdited: true }
            : d
        )
      );
    }
    setEditingTarget(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    setSaving(true);

    try {
      const [
        uploadedGalleryUrls,
        finalExistingDocs,
        uploadedNewDocs,
        finalExistingBuyerDocs,
        uploadedNewBuyerDocs,
      ] = await Promise.all([
        Promise.all(newImages.map((item) => uploadImageToCloudinary(item.file))),
        Promise.all(
          existingDocs.map(async (doc, idx): Promise<BikeDocument> => {
            const url = doc.editedFile
              ? await uploadImageToCloudinary(doc.editedFile)
              : doc.url;
            return {
              id: doc.id,
              name: doc.name.trim() || `Document ${idx + 1}`,
              url,
            };
          })
        ),
        Promise.all(
          newDocs.map(async (item, idx): Promise<BikeDocument> => {
            const url = await uploadImageToCloudinary(item.file);
            return {
              id: item.id,
              name: item.name.trim() || `Document ${existingDocs.length + idx + 1}`,
              url,
            };
          })
        ),
        Promise.all(
          existingBuyerDocs.map(async (doc, idx): Promise<BikeDocument> => {
            const url = doc.editedFile
              ? await uploadImageToCloudinary(doc.editedFile)
              : doc.url;
            return {
              id: doc.id,
              name: doc.name.trim() || `Buyer Doc ${idx + 1}`,
              url,
            };
          })
        ),
        Promise.all(
          newBuyerDocs.map(async (item, idx): Promise<BikeDocument> => {
            const url = await uploadImageToCloudinary(item.file);
            return {
              id: item.id,
              name: item.name.trim() || `Buyer Doc ${existingBuyerDocs.length + idx + 1}`,
              url,
            };
          })
        ),
      ]);

      const finalImages = [...existingImages, ...uploadedGalleryUrls.filter(Boolean)];
      const finalDocuments = [...finalExistingDocs, ...uploadedNewDocs];
      const finalBuyerDocuments = [...finalExistingBuyerDocs, ...uploadedNewBuyerDocs];

      const updatedData: Partial<Bike> = {
        ...formData,
        images: finalImages,
        documents: finalDocuments,
        rcFrontUrl: "",
        rcBackUrl: "",
        insuranceUrl: "",
        sellerIdProofUrl: "",
      };

      if (formData.status === "sold") {
        updatedData.customer = {
          name: buyerName,
          phone: buyerPhone,
          address: buyerAddress,
          documents: finalBuyerDocuments,
          idProofUrl: finalBuyerDocuments[0]?.url || "",
        };
      }

      await updateBike(id, updatedData);
      if (window.history.length > 1) {
        navigate(-1);
      } else {
        navigate(`/bike/${id}`, { replace: true });
      }
    } catch (error) {
      alert("Failed to update bike details.");
      console.error(error);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-full bg-[#0a1533] flex items-center justify-center">
        <BikeLoader variant="inline" label="Loading vehicle..." />
      </div>
    );
  }

  return (
    <div className="min-h-full flex flex-col relative overflow-hidden pb-10">
      {/* Header */}
      <header className="sticky top-0 z-20 flex items-center justify-between px-4 py-3.5 bg-[#0b0d13]/90 backdrop-blur-xl border-b border-white/[0.07] shrink-0">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate(-1)}
            className="w-9 h-9 rounded-xl bg-white/[0.06] hover:bg-white/[0.11] text-slate-300 flex items-center justify-center border border-white/10 cursor-pointer transition-all active:scale-90"
          >
            <ArrowLeft size={18} />
          </button>
          <div>
            <h1 className="font-display text-lg font-bold text-white leading-tight">
              Edit Details
            </h1>
            <p className="text-[10px] font-mono font-bold text-orange-400 uppercase tracking-widest">
              {formData.regNo}
            </p>
          </div>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto no-scrollbar p-4">
        <form id="editForm" onSubmit={handleSubmit} className="space-y-4">
          {/* Section 1: Gallery Photos */}
          <div className="moto-card p-4.5 rounded-[1.5rem] space-y-3.5">
            <h2 className="font-display text-sm font-bold text-white border-b border-white/[0.07] pb-2.5">
              Bike Photos
            </h2>

            <div className="flex flex-wrap gap-2.5">
              <div className="relative w-20 h-20 rounded-2xl border-2 border-dashed border-white/15 bg-white/[0.03] flex flex-col items-center justify-center hover:border-orange-500/40 hover:bg-orange-500/[0.05] text-slate-400 hover:text-orange-300 cursor-pointer transition-all shrink-0">
                <input
                  type="file"
                  multiple
                  accept="image/*"
                  onChange={handleImageSelect}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                />
                <ImagePlus size={19} className="mb-1" />
                <span className="text-[9px] font-bold uppercase tracking-wider">Add</span>
              </div>

              {existingImages.map((url, idx) => (
                <div
                  key={`existing-${idx}`}
                  className="relative w-20 h-20 rounded-2xl border border-white/15 shrink-0 overflow-hidden"
                >
                  <img src={url} className="w-full h-full object-cover" alt="bike" />
                  <button
                    type="button"
                    onClick={() => removeExistingImage(idx)}
                    className="absolute top-1 right-1 w-5.5 h-5.5 bg-rose-500/95 text-white rounded-full flex items-center justify-center cursor-pointer border border-white/20 shadow-sm z-20"
                  >
                    <X size={11} />
                  </button>
                </div>
              ))}

              {newImages.map((item, idx) => (
                <div
                  key={`new-${idx}`}
                  className="relative w-20 h-20 rounded-2xl border-2 border-orange-400/60 shrink-0 overflow-hidden"
                >
                  <img
                    src={item.preview}
                    className="w-full h-full object-cover opacity-85"
                    alt="preview"
                  />
                  <button
                    type="button"
                    onClick={() => removeNewImage(idx)}
                    className="absolute top-1 right-1 w-5.5 h-5.5 bg-rose-500/95 text-white rounded-full flex items-center justify-center cursor-pointer border border-white/20 shadow-sm z-20"
                  >
                    <X size={11} />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Sales & Buyer Information (Only visible if sold) */}
          {formData.status === "sold" && (
            <div className="bg-emerald-500/[0.06] p-4.5 rounded-[1.5rem] border border-emerald-400/25 space-y-3.5">
              <h2 className="font-display text-sm font-bold text-emerald-300 border-b border-emerald-400/20 pb-2.5 flex items-center gap-2">
                <CheckCircle size={15} className="text-emerald-400" /> Sales & Buyer Information
              </h2>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold text-emerald-300 uppercase tracking-[0.18em] mb-1.5">
                    Final Sold Price
                  </label>
                  <div className="relative">
                    <IndianRupee
                      size={14}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-emerald-400"
                    />
                    <input
                      type="number"
                      name="soldPrice"
                      value={formData.soldPrice || ""}
                      onChange={handleChange}
                      required
                      className="w-full pl-8 pr-3 py-3 rounded-xl moto-input font-display text-sm font-bold tabular-nums"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-emerald-300 uppercase tracking-[0.18em] mb-1.5">
                    Sold Date
                  </label>
                  <input
                    type="date"
                    name="soldDate"
                    value={formData.soldDate || ""}
                    onChange={handleChange}
                    required
                    className="w-full px-3 py-3 rounded-xl moto-input text-sm font-semibold"
                  />
                </div>
              </div>

              {/* Sale Payment Mode: On Cash / Finance */}
              <div className="space-y-2.5 pt-2 border-t border-emerald-400/15">
                <label className="block text-[10px] font-bold text-emerald-300 uppercase tracking-[0.18em]">
                  Payment Mode (On Cash / Finance)
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setFormData((prev) => ({
                        ...prev,
                        saleMode: "cash" as PaymentMode,
                        financeProvider: "",
                      }))
                    }
                    className={cn(
                      "py-2.5 rounded-xl text-xs font-bold border cursor-pointer transition-all flex items-center justify-center gap-1.5",
                      (formData.saleMode || "cash") === "cash"
                        ? "bg-emerald-500/20 border-emerald-400/40 text-emerald-300"
                        : "bg-white/[0.04] text-slate-400 border-white/10"
                    )}
                  >
                    <Banknote size={15} /> On Cash
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setFormData((prev) => ({
                        ...prev,
                        saleMode: "finance" as PaymentMode,
                      }))
                    }
                    className={cn(
                      "py-2.5 rounded-xl text-xs font-bold border cursor-pointer transition-all flex items-center justify-center gap-1.5",
                      formData.saleMode === "finance"
                        ? "bg-violet-500/20 border-violet-400/40 text-violet-300"
                        : "bg-white/[0.04] text-slate-400 border-white/10"
                    )}
                  >
                    <Landmark size={15} /> Finance
                  </button>
                </div>

                {formData.saleMode === "finance" && (
                  <input
                    type="text"
                    name="financeProvider"
                    value={formData.financeProvider || ""}
                    onChange={handleChange}
                    placeholder="Finance company (e.g. Bajaj, IDFC, Shriram...)"
                    className="w-full px-3.5 py-2.5 rounded-xl moto-input text-xs font-bold"
                  />
                )}
              </div>

              <div className="space-y-2.5 pt-2 border-t border-emerald-400/15">
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="relative">
                    <User
                      size={14}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-emerald-400/70"
                    />
                    <input
                      type="text"
                      value={buyerName}
                      onChange={(e) => setBuyerName(e.target.value)}
                      placeholder="Buyer Name"
                      required
                      className="w-full pl-9 pr-3 py-2.5 rounded-xl moto-input text-sm font-semibold"
                    />
                  </div>
                  <div className="relative">
                    <Phone
                      size={14}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-emerald-400/70"
                    />
                    <input
                      type="tel"
                      value={buyerPhone}
                      onChange={(e) => setBuyerPhone(e.target.value)}
                      placeholder="Buyer Phone"
                      required
                      className="w-full pl-9 pr-3 py-2.5 rounded-xl moto-input text-sm font-semibold tabular-nums"
                    />
                  </div>
                </div>
                <div className="relative">
                  <MapPin
                    size={14}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-emerald-400/70"
                  />
                  <input
                    type="text"
                    value={buyerAddress}
                    onChange={(e) => setBuyerAddress(e.target.value)}
                    placeholder="Buyer Address"
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl moto-input text-sm font-semibold"
                  />
                </div>
              </div>

              {/* Multiple Buyer Documents Editor */}
              <div className="space-y-2.5 pt-2 border-t border-emerald-400/15">
                <label className="block text-[10px] font-bold text-emerald-300 uppercase tracking-[0.18em]">
                  Buyer Documents ({existingBuyerDocs.length + newBuyerDocs.length})
                </label>

                {existingBuyerDocs.map((doc) => (
                  <div
                    key={doc.id}
                    className="flex items-center gap-2.5 p-2 rounded-xl bg-black/30 border border-emerald-400/20"
                  >
                    <button
                      type="button"
                      onClick={() => setEditingTarget({ kind: "existingBuyer", id: doc.id })}
                      className="relative w-12 h-12 rounded-lg overflow-hidden border border-white/15 shrink-0 bg-[#0e1017] p-0 cursor-pointer"
                    >
                      <img
                        src={doc.previewUrl || doc.url}
                        alt={doc.name}
                        className="w-full h-full object-cover"
                      />
                      {doc.editedFile && (
                        <span className="absolute bottom-0 inset-x-0 bg-emerald-600 text-white text-[7px] font-extrabold text-center uppercase">
                          Edited
                        </span>
                      )}
                    </button>

                    <input
                      type="text"
                      value={doc.name}
                      onChange={(e) => renameExistingBuyerDoc(doc.id, e.target.value)}
                      placeholder="Label (e.g. Aadhaar, Delivery...)"
                      className="flex-1 min-w-0 px-3 py-2 rounded-lg moto-input text-xs font-bold"
                    />

                    <button
                      type="button"
                      onClick={() => setEditingTarget({ kind: "existingBuyer", id: doc.id })}
                      className="w-8 h-8 rounded-lg bg-sky-500/15 text-sky-400 border border-sky-400/25 flex items-center justify-center cursor-pointer shrink-0"
                    >
                      <Crop size={14} />
                    </button>

                    <button
                      type="button"
                      onClick={() => removeExistingBuyerDoc(doc.id)}
                      className="w-8 h-8 rounded-lg bg-rose-500/15 text-rose-400 border border-rose-400/25 flex items-center justify-center cursor-pointer shrink-0"
                    >
                      <X size={15} />
                    </button>
                  </div>
                ))}

                {newBuyerDocs.map((doc) => (
                  <div
                    key={doc.id}
                    className="flex items-center gap-2.5 p-2 rounded-xl bg-sky-500/[0.08] border border-sky-400/25"
                  >
                    <button
                      type="button"
                      onClick={() => setEditingTarget({ kind: "newBuyer", id: doc.id })}
                      className="relative w-12 h-12 rounded-lg overflow-hidden border border-sky-400/40 shrink-0 bg-[#0e1017] p-0 cursor-pointer"
                    >
                      <img
                        src={doc.preview}
                        alt="new buyer doc"
                        className="w-full h-full object-cover"
                      />
                      <span className="absolute bottom-0 inset-x-0 bg-sky-600 text-white text-[7px] font-extrabold text-center uppercase">
                        {doc.isEdited ? "Edited" : "New"}
                      </span>
                    </button>

                    <input
                      type="text"
                      value={doc.name}
                      onChange={(e) => renameNewBuyerDoc(doc.id, e.target.value)}
                      placeholder="Label (e.g. Aadhaar, Delivery...)"
                      className="flex-1 min-w-0 px-3 py-2 rounded-lg moto-input text-xs font-bold"
                    />

                    <button
                      type="button"
                      onClick={() => setEditingTarget({ kind: "newBuyer", id: doc.id })}
                      className="w-8 h-8 rounded-lg bg-sky-500/20 text-sky-300 border border-sky-400/30 flex items-center justify-center cursor-pointer shrink-0"
                    >
                      <Crop size={14} />
                    </button>

                    <button
                      type="button"
                      onClick={() => removeNewBuyerDoc(doc.id)}
                      className="w-8 h-8 rounded-lg bg-rose-500/15 text-rose-400 border border-rose-400/25 flex items-center justify-center cursor-pointer shrink-0"
                    >
                      <X size={15} />
                    </button>
                  </div>
                ))}

                <div className="relative w-full py-3 rounded-xl border-2 border-dashed border-emerald-400/30 bg-emerald-500/[0.04] hover:bg-emerald-500/[0.08] flex items-center justify-center gap-2 text-emerald-300 transition-colors cursor-pointer">
                  <input
                    type="file"
                    multiple
                    accept="image/*"
                    onChange={handleAddBuyerDocs}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                  />
                  <ImagePlus size={16} />
                  <span className="text-xs font-bold">+ Add Buyer Photos / ID Proofs</span>
                </div>
              </div>
            </div>
          )}

          {/* Section 2: Vehicle Info */}
          <div className="moto-card p-4.5 rounded-[1.5rem] space-y-3.5">
            <h2 className="font-display text-sm font-bold text-white border-b border-white/[0.07] pb-2.5">
              Vehicle Information
            </h2>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-[0.18em] mb-1.5">
                  Brand / Make
                </label>
                <input
                  type="text"
                  name="make"
                  value={formData.make || ""}
                  onChange={handleChange}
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
                  value={formData.model || ""}
                  onChange={handleChange}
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
                  value={formData.regNo || ""}
                  onChange={handleChange}
                  required
                  className="w-full px-3.5 py-3 rounded-xl moto-input font-mono text-xs font-bold uppercase tracking-wider"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-[0.18em] mb-1.5">
                  Mfg Year
                </label>
                <input
                  type="number"
                  name="year"
                  value={formData.year || ""}
                  onChange={handleChange}
                  required
                  className="w-full px-3.5 py-3 rounded-xl moto-input text-sm font-semibold tabular-nums"
                />
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-[0.18em] mb-1.5">
                KM Driven
              </label>
              <input
                type="number"
                name="kmDriven"
                value={formData.kmDriven || ""}
                onChange={handleChange}
                required
                className="w-full px-3.5 py-3 rounded-xl moto-input text-sm font-semibold tabular-nums"
              />
            </div>

            {/* Ownership Count */}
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
                  const active = (formData.ownershipCount || 0) === opt.value;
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

          {/* Section 3: Acquisition Details */}
          <div className="moto-card p-4.5 rounded-[1.5rem] space-y-3.5">
            <h2 className="font-display text-sm font-bold text-white border-b border-white/[0.07] pb-2.5">
              Acquisition Details
            </h2>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-[0.18em] mb-1.5">
                  Purchase Price
                </label>
                <div className="relative">
                  <IndianRupee
                    size={14}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
                  />
                  <input
                    type="number"
                    name="purchasePrice"
                    value={formData.purchasePrice || ""}
                    onChange={handleChange}
                    required
                    className="w-full pl-8 pr-3 py-3 rounded-xl moto-input text-sm font-bold tabular-nums"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[10px] font-bold text-amber-400 uppercase tracking-[0.18em] mb-1.5">
                  Hold / Pending
                </label>
                <div className="relative">
                  <IndianRupee
                    size={14}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-amber-400"
                  />
                  <input
                    type="number"
                    name="holdAmount"
                    value={formData.holdAmount ?? ""}
                    onChange={handleChange}
                    placeholder="0"
                    className="w-full pl-8 pr-3 py-3 rounded-xl bg-amber-500/[0.08] border border-amber-400/25 focus:border-amber-400 outline-none text-sm font-bold text-amber-300 tabular-nums"
                  />
                </div>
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
                      "py-2.5 rounded-xl text-xs font-bold border cursor-pointer transition-all flex items-center justify-center gap-1.5",
                      (formData.purchaseMode || "cash") === "cash"
                        ? "bg-emerald-500/20 border-emerald-400/40 text-emerald-300"
                        : "bg-white/[0.04] text-slate-400 border-white/10"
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
                      "py-2.5 rounded-xl text-xs font-bold border cursor-pointer transition-all flex items-center justify-center gap-1.5",
                      formData.purchaseMode === "finance"
                        ? "bg-violet-500/20 border-violet-400/40 text-violet-300"
                        : "bg-white/[0.04] text-slate-400 border-white/10"
                    )}
                  >
                    <Landmark size={15} /> Finance
                  </button>
                </div>
              </div>

              <div className="col-span-2">
                <label className="block text-[10px] font-bold text-rose-400 uppercase tracking-[0.18em] mb-1.5">
                  Pending Challan
                </label>
                <div className="relative">
                  <IndianRupee
                    size={14}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-rose-400"
                  />
                  <input
                    type="number"
                    name="pendingChallan"
                    value={formData.pendingChallan || ""}
                    onChange={handleChange}
                    className="w-full pl-8 pr-3 py-3 rounded-xl bg-rose-500/[0.08] border border-rose-500/25 focus:border-rose-400 outline-none text-sm font-bold text-rose-300 tabular-nums"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-[0.18em] mb-1.5">
                Purchase Date
              </label>
              <input
                type="date"
                name="purchaseDate"
                value={formData.purchaseDate || ""}
                onChange={handleChange}
                required
                className="w-full px-3.5 py-3 rounded-xl moto-input text-sm font-semibold"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-[0.18em] mb-1.5">
                  Seller Name
                </label>
                <input
                  type="text"
                  name="sellerName"
                  value={formData.sellerName || ""}
                  onChange={handleChange}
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
                  value={formData.sellerPhone || ""}
                  onChange={handleChange}
                  className="w-full px-3.5 py-3 rounded-xl moto-input text-sm font-semibold tabular-nums"
                />
              </div>
            </div>
          </div>

          {/* Section 4: Dynamic Bike Documents Editor */}
          <div className="moto-card p-4.5 rounded-[1.5rem] space-y-3.5">
            <div className="flex justify-between items-center border-b border-white/[0.07] pb-2.5">
              <h2 className="font-display text-sm font-bold text-white">Documents</h2>
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                {existingDocs.length + newDocs.length} Total
              </span>
            </div>

            <div className="space-y-2.5">
              {existingDocs.map((doc) => (
                <div
                  key={doc.id}
                  className="flex items-center gap-2.5 p-2.5 rounded-2xl bg-black/30 border border-white/10"
                >
                  <button
                    type="button"
                    onClick={() => setEditingTarget({ kind: "existing", id: doc.id })}
                    className="relative w-13 h-13 rounded-xl overflow-hidden border border-white/15 shrink-0 bg-[#0e1017] p-0 cursor-pointer"
                    title="Crop or Mark Document"
                  >
                    <img
                      src={doc.previewUrl || doc.url}
                      alt={doc.name}
                      className="w-full h-full object-cover"
                    />
                    {doc.editedFile && (
                      <span className="absolute bottom-0 inset-x-0 bg-emerald-600 text-white text-[7px] font-extrabold text-center uppercase">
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
                      onChange={(e) => renameExistingDoc(doc.id, e.target.value)}
                      placeholder="Document name..."
                      required
                      className="w-full px-3 py-2 rounded-xl moto-input text-xs font-bold"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() => setEditingTarget({ kind: "existing", id: doc.id })}
                    className="w-8 h-8 rounded-xl bg-sky-500/15 border border-sky-400/25 text-sky-400 flex items-center justify-center cursor-pointer shrink-0 hover:bg-sky-500/25"
                    title="Crop & Mark Document"
                  >
                    <Crop size={14} />
                  </button>

                  <button
                    type="button"
                    onClick={() => removeExistingDoc(doc.id)}
                    className="w-8 h-8 rounded-xl bg-rose-500/15 border border-rose-400/25 text-rose-400 flex items-center justify-center cursor-pointer shrink-0 hover:bg-rose-500/25"
                  >
                    <X size={15} />
                  </button>
                </div>
              ))}

              {newDocs.map((doc) => (
                <div
                  key={doc.id}
                  className="flex items-center gap-2.5 p-2.5 rounded-2xl bg-sky-500/[0.08] border border-sky-400/25"
                >
                  <button
                    type="button"
                    onClick={() => setEditingTarget({ kind: "new", id: doc.id })}
                    className="relative w-13 h-13 rounded-xl overflow-hidden border border-sky-400/40 shrink-0 bg-[#0e1017] p-0 cursor-pointer"
                    title="Crop or Mark Document"
                  >
                    <img src={doc.preview} alt="new doc" className="w-full h-full object-cover" />
                    <span className="absolute bottom-0 inset-x-0 bg-sky-600 text-white text-[7px] font-bold text-center uppercase">
                      {doc.isEdited ? "Edited" : "New"}
                    </span>
                  </button>

                  <div className="flex-1 min-w-0">
                    <label className="block text-[9px] font-bold text-sky-300 uppercase tracking-[0.18em] mb-1">
                      Document Name
                    </label>
                    <input
                      type="text"
                      value={doc.name}
                      onChange={(e) => renameNewDoc(doc.id, e.target.value)}
                      placeholder="e.g. RC Front, NOC, Insurance..."
                      required
                      className="w-full px-3 py-2 rounded-xl moto-input text-xs font-bold"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() => setEditingTarget({ kind: "new", id: doc.id })}
                    className="w-8 h-8 rounded-xl bg-sky-500/20 border border-sky-400/30 text-sky-300 flex items-center justify-center cursor-pointer shrink-0"
                    title="Crop & Mark Document"
                  >
                    <Crop size={14} />
                  </button>

                  <button
                    type="button"
                    onClick={() => removeNewDoc(doc.id)}
                    className="w-8 h-8 rounded-xl bg-rose-500/15 border border-rose-400/25 text-rose-400 flex items-center justify-center cursor-pointer shrink-0"
                  >
                    <X size={15} />
                  </button>
                </div>
              ))}
            </div>

            <div className="relative w-full py-4 rounded-2xl border-2 border-dashed border-white/15 bg-white/[0.025] hover:border-orange-500/40 hover:bg-orange-500/[0.05] flex flex-col items-center justify-center text-slate-400 hover:text-orange-300 transition-all cursor-pointer">
              <input
                type="file"
                multiple
                accept="image/*"
                onChange={handleAddDocs}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
              />
              <FileText size={20} className="mb-1" />
              <span className="text-xs font-bold text-slate-200">+ Add More Documents</span>
            </div>
          </div>

          {/* Notes */}
          <div className="moto-card p-4.5 rounded-[1.5rem]">
            <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-[0.18em] mb-2">
              Internal Notes
            </label>
            <textarea
              name="notes"
              value={formData.notes || ""}
              onChange={handleChange}
              rows={3}
              placeholder="Any important repairs or details..."
              className="w-full px-3.5 py-3 rounded-xl moto-input text-sm font-medium resize-none"
            />
          </div>

          {/* Save Button */}
          <button
            type="submit"
            disabled={saving}
            className="w-full py-4 rounded-2xl btn-copper font-display font-bold text-sm flex justify-center items-center gap-2 border-none cursor-pointer mt-2"
          >
            {saving ? (
              <Loader2 size={20} className="animate-spin" />
            ) : (
              <>
                <Save size={18} /> Save All Changes
              </>
            )}
          </button>
        </form>
      </div>

      <DocumentEditorModal
        isOpen={!!activeEditorDoc}
        imageSrc={activeEditorDoc?.src || ""}
        title={activeEditorDoc?.title || "Edit Document"}
        onClose={() => setEditingTarget(null)}
        onSave={handleSaveEditedDoc}
      />

      {saving && (
        <BikeLoader variant="fullscreen" label="Saving changes..." />
      )}
    </div>
  );
}
