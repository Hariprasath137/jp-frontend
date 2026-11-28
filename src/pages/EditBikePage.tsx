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
} from "lucide-react";
import { getBikeById, updateBike } from "../services/bikeService";
import { uploadImageToCloudinary } from "../lib/uploadImage";
import DocumentEditorModal from "../components/DocumentEditorModal";
import type { Bike, BikeDocument } from "../types";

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

// Load dynamic bike documents or convert legacy 4 fields automatically
const extractExistingDocuments = (data: Bike): EditableExistingDoc[] => {
  if (Array.isArray(data.documents)) return data.documents;
  const legacyDocs: EditableExistingDoc[] = [];
  if (data.rcFrontUrl)
    legacyDocs.push({
      id: "legacy-rc-front",
      name: "RC Front",
      url: data.rcFrontUrl,
    });
  if (data.rcBackUrl)
    legacyDocs.push({
      id: "legacy-rc-back",
      name: "RC Back",
      url: data.rcBackUrl,
    });
  if (data.insuranceUrl)
    legacyDocs.push({
      id: "legacy-insurance",
      name: "Insurance",
      url: data.insuranceUrl,
    });
  if (data.sellerIdProofUrl)
    legacyDocs.push({
      id: "legacy-seller-id",
      name: "Seller ID",
      url: data.sellerIdProofUrl,
    });
  return legacyDocs;
};

// Load multiple buyer documents or convert legacy single idProofUrl
const extractBuyerDocuments = (data: Bike): EditableExistingDoc[] => {
  if (!data.customer) return [];
  if (Array.isArray(data.customer.documents)) return data.customer.documents;
  if (data.customer.idProofUrl) {
    return [
      {
        id: "legacy-buyer-id",
        name: "Buyer ID",
        url: data.customer.idProofUrl,
      },
    ];
  }
  return [];
};

export default function EditBikePage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState<Partial<Bike>>({});

  // Gallery Image States
  const [existingImages, setExistingImages] = useState<string[]>([]);
  const [newImages, setNewImages] = useState<
    { file: File; preview: string }[]
  >([]);

  // Bike Documents States
  const [existingDocs, setExistingDocs] = useState<EditableExistingDoc[]>([]);
  const [newDocs, setNewDocs] = useState<NewDocItem[]>([]);

  // Buyer Info & Multiple Buyer Documents States (For Sold Bikes)
  const [buyerName, setBuyerName] = useState("");
  const [buyerPhone, setBuyerPhone] = useState("");
  const [buyerAddress, setBuyerAddress] = useState("");
  const [existingBuyerDocs, setExistingBuyerDocs] = useState<
    EditableExistingDoc[]
  >([]);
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

  // --- GALLERY IMAGE HANDLING ---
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
    setExistingImages((prev) =>
      prev.filter((_, index) => index !== indexToRemove)
    );
  };

  const removeNewImage = (indexToRemove: number) => {
    setNewImages((prev) => prev.filter((_, index) => index !== indexToRemove));
  };

  // --- BIKE DOCUMENT HANDLING ---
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
    setExistingDocs((prev) =>
      prev.map((d) => (d.id === docId ? { ...d, name } : d))
    );
  };

  const removeExistingDoc = (docId: string) => {
    setExistingDocs((prev) => prev.filter((d) => d.id !== docId));
    if (editingTarget?.kind === "existing" && editingTarget.id === docId) {
      setEditingTarget(null);
    }
  };

  const renameNewDoc = (docId: string, name: string) => {
    setNewDocs((prev) =>
      prev.map((d) => (d.id === docId ? { ...d, name } : d))
    );
  };

  const removeNewDoc = (docId: string) => {
    setNewDocs((prev) => prev.filter((d) => d.id !== docId));
    if (editingTarget?.kind === "new" && editingTarget.id === docId) {
      setEditingTarget(null);
    }
  };

  // --- BUYER DOCUMENT HANDLING ---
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
    setExistingBuyerDocs((prev) =>
      prev.map((d) => (d.id === docId ? { ...d, name } : d))
    );
  };

  const removeExistingBuyerDoc = (docId: string) => {
    setExistingBuyerDocs((prev) => prev.filter((d) => d.id !== docId));
    if (editingTarget?.kind === "existingBuyer" && editingTarget.id === docId) {
      setEditingTarget(null);
    }
  };

  const renameNewBuyerDoc = (docId: string, name: string) => {
    setNewBuyerDocs((prev) =>
      prev.map((d) => (d.id === docId ? { ...d, name } : d))
    );
  };

  const removeNewBuyerDoc = (docId: string) => {
    setNewBuyerDocs((prev) => prev.filter((d) => d.id !== docId));
    if (editingTarget?.kind === "newBuyer" && editingTarget.id === docId) {
      setEditingTarget(null);
    }
  };

  // Active Document for Crop & Markup Modal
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
      return found
        ? { src: found.preview, title: found.name || "Edit Document" }
        : null;
    }
    if (editingTarget.kind === "existingBuyer") {
      const found = existingBuyerDocs.find((d) => d.id === editingTarget.id);
      return found
        ? { src: found.previewUrl || found.url, title: found.name || "Edit Buyer Doc" }
        : null;
    }
    const found = newBuyerDocs.find((d) => d.id === editingTarget.id);
    return found
      ? { src: found.preview, title: found.name || "Edit Buyer Doc" }
      : null;
  })();

  const handleSaveEditedDoc = (editedFile: File, editedPreview: string) => {
    if (!editingTarget) return;
    if (editingTarget.kind === "existing") {
      setExistingDocs((prev) =>
        prev.map((d) =>
          d.id === editingTarget.id
            ? { ...d, editedFile, previewUrl: editedPreview }
            : d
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
          d.id === editingTarget.id
            ? { ...d, editedFile, previewUrl: editedPreview }
            : d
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

  // --- SUBMIT ---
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
              name:
                item.name.trim() || `Document ${existingDocs.length + idx + 1}`,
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
              name:
                item.name.trim() ||
                `Buyer Doc ${existingBuyerDocs.length + idx + 1}`,
              url,
            };
          })
        ),
      ]);

      const finalImages = [
        ...existingImages,
        ...uploadedGalleryUrls.filter(Boolean),
      ];
      const finalDocuments = [...finalExistingDocs, ...uploadedNewDocs];
      const finalBuyerDocuments = [
        ...finalExistingBuyerDocs,
        ...uploadedNewBuyerDocs,
      ];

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
      navigate(`/bike/${id}`);
    } catch (error) {
      alert("Failed to update bike details.");
      console.error(error);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <Loader2 size={32} className="animate-spin text-blue-600" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col relative overflow-hidden">
      {/* Header */}
      <header className="sticky top-0 z-20 flex items-center justify-between p-4 bg-white/90 backdrop-blur-md border-b border-slate-200 shrink-0">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate(-1)}
            className="w-10 h-10 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center border-none cursor-pointer hover:bg-slate-200"
          >
            <ArrowLeft size={20} />
          </button>
          <div>
            <h1 className="text-lg font-black text-slate-900 leading-tight">
              Edit Details
            </h1>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">
              {formData.regNo}
            </p>
          </div>
        </div>
      </header>

      {/* Form Content */}
      <div className="flex-1 overflow-y-auto no-scrollbar p-5">
        <form id="editForm" onSubmit={handleSubmit} className="space-y-6">
          {/* Section 1: Gallery Photos */}
          <div className="bg-white p-5 rounded-3xl shadow-sm border border-slate-100 space-y-4">
            <h2 className="text-sm font-black text-slate-900 mb-2 border-b border-slate-100 pb-2">
              Bike Photos
            </h2>

            <div className="flex flex-wrap gap-3">
              <div className="relative w-20 h-20 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 flex flex-col items-center justify-center hover:bg-slate-100 cursor-pointer transition-colors shrink-0">
                <input
                  type="file"
                  multiple
                  accept="image/*"
                  onChange={handleImageSelect}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                />
                <ImagePlus size={20} className="text-slate-400 mb-1" />
                <span className="text-[9px] font-bold text-slate-500 uppercase tracking-wider">
                  Add
                </span>
              </div>

              {existingImages.map((url, idx) => (
                <div
                  key={`existing-${idx}`}
                  className="relative w-20 h-20 rounded-xl border border-slate-200 shrink-0 overflow-hidden"
                >
                  <img
                    src={url}
                    className="w-full h-full object-cover"
                    alt="bike"
                  />
                  <button
                    type="button"
                    onClick={() => removeExistingImage(idx)}
                    className="absolute top-1 right-1 w-6 h-6 bg-red-500/90 text-white rounded-full flex items-center justify-center cursor-pointer border-none shadow-sm z-20"
                  >
                    <X size={12} />
                  </button>
                </div>
              ))}

              {newImages.map((item, idx) => (
                <div
                  key={`new-${idx}`}
                  className="relative w-20 h-20 rounded-xl border-2 border-blue-200 shrink-0 overflow-hidden"
                >
                  <img
                    src={item.preview}
                    className="w-full h-full object-cover opacity-80"
                    alt="preview"
                  />
                  <div className="absolute inset-0 border-2 border-blue-400 rounded-xl pointer-events-none"></div>
                  <button
                    type="button"
                    onClick={() => removeNewImage(idx)}
                    className="absolute top-1 right-1 w-6 h-6 bg-red-500/90 text-white rounded-full flex items-center justify-center cursor-pointer border-none shadow-sm z-20"
                  >
                    <X size={12} />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Sales & Buyer Information (Only visible if sold) */}
          {formData.status === "sold" && (
            <div className="bg-green-50/50 p-5 rounded-3xl shadow-sm border border-green-100 space-y-4">
              <h2 className="text-sm font-black text-green-800 mb-2 border-b border-green-200/50 pb-2 flex items-center gap-2">
                <CheckCircle size={16} className="text-green-600" /> Sales &
                Buyer Information
              </h2>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-extrabold text-green-700 uppercase tracking-widest mb-1.5">
                    Final Sold Price
                  </label>
                  <div className="relative">
                    <IndianRupee
                      size={16}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-green-600"
                    />
                    <input
                      type="number"
                      name="soldPrice"
                      value={formData.soldPrice || ""}
                      onChange={handleChange}
                      required
                      className="w-full pl-9 pr-4 py-3 rounded-xl bg-white border border-green-200 outline-none text-sm font-black text-slate-900 focus:border-green-500"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-[10px] font-extrabold text-green-700 uppercase tracking-widest mb-1.5">
                    Sold Date
                  </label>
                  <input
                    type="date"
                    name="soldDate"
                    value={formData.soldDate || ""}
                    onChange={handleChange}
                    required
                    className="w-full px-4 py-3 rounded-xl bg-white border border-green-200 outline-none text-sm font-bold text-slate-900 focus:border-green-500"
                  />
                </div>
              </div>

              <div className="space-y-3 pt-2 border-t border-green-200/50">
                <div className="grid grid-cols-2 gap-3">
                  <div className="relative">
                    <User
                      size={15}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-green-600/70"
                    />
                    <input
                      type="text"
                      value={buyerName}
                      onChange={(e) => setBuyerName(e.target.value)}
                      placeholder="Buyer Name"
                      required
                      className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-white border border-green-200 outline-none text-sm font-bold text-slate-900"
                    />
                  </div>
                  <div className="relative">
                    <Phone
                      size={15}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-green-600/70"
                    />
                    <input
                      type="tel"
                      value={buyerPhone}
                      onChange={(e) => setBuyerPhone(e.target.value)}
                      placeholder="Buyer Phone"
                      required
                      className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-white border border-green-200 outline-none text-sm font-bold text-slate-900"
                    />
                  </div>
                </div>
                <div className="relative">
                  <MapPin
                    size={15}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-green-600/70"
                  />
                  <input
                    type="text"
                    value={buyerAddress}
                    onChange={(e) => setBuyerAddress(e.target.value)}
                    placeholder="Buyer Address"
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-white border border-green-200 outline-none text-sm font-bold text-slate-900"
                  />
                </div>
              </div>

              {/* Multiple Buyer Documents Editor */}
              <div className="space-y-3 pt-2 border-t border-green-200/50">
                <div className="flex justify-between items-center">
                  <label className="text-[10px] font-extrabold text-green-700 uppercase tracking-widest">
                    Buyer Documents ({existingBuyerDocs.length + newBuyerDocs.length})
                  </label>
                </div>

                {existingBuyerDocs.map((doc) => (
                  <div
                    key={doc.id}
                    className="flex items-center gap-2.5 p-2 rounded-xl bg-white border border-green-200"
                  >
                    <button
                      type="button"
                      onClick={() =>
                        setEditingTarget({ kind: "existingBuyer", id: doc.id })
                      }
                      className="relative w-12 h-12 rounded-lg overflow-hidden border border-slate-200 shrink-0 bg-slate-50 p-0 cursor-pointer"
                    >
                      <img
                        src={doc.previewUrl || doc.url}
                        alt={doc.name}
                        className="w-full h-full object-cover"
                      />
                      {doc.editedFile && (
                        <span className="absolute bottom-0 left-0 right-0 bg-emerald-600 text-white text-[7px] font-extrabold text-center uppercase">
                          Edited
                        </span>
                      )}
                    </button>

                    <input
                      type="text"
                      value={doc.name}
                      onChange={(e) =>
                        renameExistingBuyerDoc(doc.id, e.target.value)
                      }
                      placeholder="Label (e.g. Aadhaar, Delivery...)"
                      className="flex-1 min-w-0 px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 outline-none text-xs font-bold text-slate-900"
                    />

                    <button
                      type="button"
                      onClick={() =>
                        setEditingTarget({ kind: "existingBuyer", id: doc.id })
                      }
                      className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center border-none cursor-pointer shrink-0"
                    >
                      <Crop size={14} />
                    </button>

                    <button
                      type="button"
                      onClick={() => removeExistingBuyerDoc(doc.id)}
                      className="w-8 h-8 rounded-lg bg-red-50 text-red-500 flex items-center justify-center border-none cursor-pointer shrink-0"
                    >
                      <X size={15} />
                    </button>
                  </div>
                ))}

                {newBuyerDocs.map((doc) => (
                  <div
                    key={doc.id}
                    className="flex items-center gap-2.5 p-2 rounded-xl bg-blue-50/70 border border-blue-200"
                  >
                    <button
                      type="button"
                      onClick={() =>
                        setEditingTarget({ kind: "newBuyer", id: doc.id })
                      }
                      className="relative w-12 h-12 rounded-lg overflow-hidden border border-blue-300 shrink-0 bg-white p-0 cursor-pointer"
                    >
                      <img
                        src={doc.preview}
                        alt="new buyer doc"
                        className="w-full h-full object-cover"
                      />
                      <span className="absolute bottom-0 left-0 right-0 bg-blue-600 text-white text-[7px] font-extrabold text-center uppercase">
                        {doc.isEdited ? "Edited" : "New"}
                      </span>
                    </button>

                    <input
                      type="text"
                      value={doc.name}
                      onChange={(e) => renameNewBuyerDoc(doc.id, e.target.value)}
                      placeholder="Label (e.g. Aadhaar, Delivery...)"
                      className="flex-1 min-w-0 px-3 py-2 rounded-lg bg-white border border-blue-200 outline-none text-xs font-bold text-slate-900"
                    />

                    <button
                      type="button"
                      onClick={() =>
                        setEditingTarget({ kind: "newBuyer", id: doc.id })
                      }
                      className="w-8 h-8 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center border-none cursor-pointer shrink-0"
                    >
                      <Crop size={14} />
                    </button>

                    <button
                      type="button"
                      onClick={() => removeNewBuyerDoc(doc.id)}
                      className="w-8 h-8 rounded-lg bg-red-50 text-red-500 flex items-center justify-center border-none cursor-pointer shrink-0"
                    >
                      <X size={15} />
                    </button>
                  </div>
                ))}

                <div className="relative w-full py-3 rounded-xl border-2 border-dashed border-green-300 bg-white/80 flex items-center justify-center gap-2 text-green-700 hover:bg-white transition-colors cursor-pointer">
                  <input
                    type="file"
                    multiple
                    accept="image/*"
                    onChange={handleAddBuyerDocs}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                  />
                  <ImagePlus size={16} />
                  <span className="text-xs font-bold">
                    + Add Buyer Photos / ID Proofs
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Section 2: Vehicle Info */}
          <div className="bg-white p-5 rounded-3xl shadow-sm border border-slate-100 space-y-4">
            <h2 className="text-sm font-black text-slate-900 mb-2 border-b border-slate-100 pb-2">
              Vehicle Information
            </h2>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-[10px] font-extrabold text-slate-500 uppercase tracking-widest mb-1.5">
                  Brand / Make
                </label>
                <input
                  type="text"
                  name="make"
                  value={formData.make || ""}
                  onChange={handleChange}
                  required
                  className="w-full px-4 py-3 rounded-xl bg-slate-50 border border-slate-200 outline-none text-sm font-bold focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-[10px] font-extrabold text-slate-500 uppercase tracking-widest mb-1.5">
                  Model
                </label>
                <input
                  type="text"
                  name="model"
                  value={formData.model || ""}
                  onChange={handleChange}
                  required
                  className="w-full px-4 py-3 rounded-xl bg-slate-50 border border-slate-200 outline-none text-sm font-bold focus:border-blue-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-[10px] font-extrabold text-slate-500 uppercase tracking-widest mb-1.5">
                  Reg Number
                </label>
                <input
                  type="text"
                  name="regNo"
                  value={formData.regNo || ""}
                  onChange={handleChange}
                  required
                  className="w-full px-4 py-3 rounded-xl bg-slate-50 border border-slate-200 outline-none text-sm font-black uppercase focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-[10px] font-extrabold text-slate-500 uppercase tracking-widest mb-1.5">
                  Mfg Year
                </label>
                <input
                  type="number"
                  name="year"
                  value={formData.year || ""}
                  onChange={handleChange}
                  required
                  className="w-full px-4 py-3 rounded-xl bg-slate-50 border border-slate-200 outline-none text-sm font-bold focus:border-blue-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-extrabold text-slate-500 uppercase tracking-widest mb-1.5">
                KM Driven
              </label>
              <input
                type="number"
                name="kmDriven"
                value={formData.kmDriven || ""}
                onChange={handleChange}
                required
                className="w-full px-4 py-3 rounded-xl bg-slate-50 border border-slate-200 outline-none text-sm font-bold focus:border-blue-500"
              />
            </div>
          </div>

          {/* Section 3: Acquisition Details */}
          <div className="bg-white p-5 rounded-3xl shadow-sm border border-slate-100 space-y-4">
            <h2 className="text-sm font-black text-slate-900 mb-2 border-b border-slate-100 pb-2">
              Acquisition Details
            </h2>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-[10px] font-extrabold text-slate-500 uppercase tracking-widest mb-1.5">
                  Purchase Price
                </label>
                <div className="relative">
                  <IndianRupee
                    size={16}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                  <input
                    type="number"
                    name="purchasePrice"
                    value={formData.purchasePrice || ""}
                    onChange={handleChange}
                    required
                    className="w-full pl-9 pr-4 py-3 rounded-xl bg-slate-50 border border-slate-200 outline-none text-sm font-bold focus:border-blue-500"
                  />
                </div>
              </div>
              <div>
              <label className="block text-[10px] font-extrabold text-amber-600 uppercase tracking-widest mb-1.5">
                Hold / Pending Amount
              </label>
              <div className="relative">
                <IndianRupee
                  size={16}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-amber-500"
                />
                <input
                  type="number"
                  name="holdAmount"
                  value={formData.holdAmount ?? ""}
                  onChange={handleChange}
                  placeholder="0"
                  className="w-full pl-9 pr-4 py-3 rounded-xl bg-amber-50 border border-amber-200 outline-none text-sm font-bold text-amber-800 focus:border-amber-500"
                />
              </div>
            </div>
              <div>
                <label className="block text-[10px] font-extrabold text-slate-500 uppercase tracking-widest mb-1.5">
                  Pending Challan
                </label>
                <div className="relative">
                  <IndianRupee
                    size={16}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                  <input
                    type="number"
                    name="pendingChallan"
                    value={formData.pendingChallan || ""}
                    onChange={handleChange}
                    className="w-full pl-9 pr-4 py-3 rounded-xl bg-slate-50 border border-slate-200 outline-none text-sm font-bold text-red-600 focus:border-blue-500"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-extrabold text-slate-500 uppercase tracking-widest mb-1.5">
                Purchase Date
              </label>
              <input
                type="date"
                name="purchaseDate"
                value={formData.purchaseDate || ""}
                onChange={handleChange}
                required
                className="w-full px-4 py-3 rounded-xl bg-slate-50 border border-slate-200 outline-none text-sm font-bold focus:border-blue-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-[10px] font-extrabold text-slate-500 uppercase tracking-widest mb-1.5">
                  Seller Name
                </label>
                <input
                  type="text"
                  name="sellerName"
                  value={formData.sellerName || ""}
                  onChange={handleChange}
                  className="w-full px-4 py-3 rounded-xl bg-slate-50 border border-slate-200 outline-none text-sm font-bold focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-[10px] font-extrabold text-slate-500 uppercase tracking-widest mb-1.5">
                  Seller Phone
                </label>
                <input
                  type="tel"
                  name="sellerPhone"
                  value={formData.sellerPhone || ""}
                  onChange={handleChange}
                  className="w-full px-4 py-3 rounded-xl bg-slate-50 border border-slate-200 outline-none text-sm font-bold focus:border-blue-500"
                />
              </div>
            </div>
          </div>

          {/* Section 4: Dynamic Bike Documents Editor */}
          <div className="bg-white p-5 rounded-3xl shadow-sm border border-slate-100 space-y-4">
            <div className="flex justify-between items-center border-b border-slate-100 pb-2">
              <h2 className="text-sm font-black text-slate-900">Documents</h2>
              <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest">
                {existingDocs.length + newDocs.length} Total
              </span>
            </div>

            <div className="space-y-3">
              {existingDocs.map((doc) => (
                <div
                  key={doc.id}
                  className="flex items-center gap-2.5 p-2.5 rounded-xl bg-slate-50 border border-slate-200"
                >
                  <button
                    type="button"
                    onClick={() =>
                      setEditingTarget({ kind: "existing", id: doc.id })
                    }
                    className="relative w-14 h-14 rounded-lg overflow-hidden border border-slate-200 shrink-0 bg-white p-0 cursor-pointer"
                    title="Crop or Mark Document"
                  >
                    <img
                      src={doc.previewUrl || doc.url}
                      alt={doc.name}
                      className="w-full h-full object-cover"
                    />
                    {doc.editedFile && (
                      <span className="absolute bottom-0.5 left-0.5 bg-emerald-600 text-white text-[7px] font-extrabold px-1 rounded uppercase">
                        Edited
                      </span>
                    )}
                  </button>

                  <div className="flex-1 min-w-0">
                    <label className="block text-[9px] font-extrabold text-slate-400 uppercase tracking-widest mb-1">
                      Document Name
                    </label>
                    <input
                      type="text"
                      value={doc.name}
                      onChange={(e) => renameExistingDoc(doc.id, e.target.value)}
                      placeholder="Document name..."
                      required
                      className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 focus:border-blue-500 outline-none text-sm font-bold text-slate-900"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      setEditingTarget({ kind: "existing", id: doc.id })
                    }
                    className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center border-none cursor-pointer shrink-0 hover:bg-blue-100"
                    title="Crop & Mark Document"
                  >
                    <Crop size={15} />
                  </button>

                  <button
                    type="button"
                    onClick={() => removeExistingDoc(doc.id)}
                    className="w-8 h-8 rounded-lg bg-red-50 text-red-500 flex items-center justify-center border-none cursor-pointer shrink-0 hover:bg-red-100"
                  >
                    <X size={16} />
                  </button>
                </div>
              ))}

              {newDocs.map((doc) => (
                <div
                  key={doc.id}
                  className="flex items-center gap-2.5 p-2.5 rounded-xl bg-blue-50/50 border border-blue-200"
                >
                  <button
                    type="button"
                    onClick={() => setEditingTarget({ kind: "new", id: doc.id })}
                    className="relative w-14 h-14 rounded-lg overflow-hidden border border-blue-300 shrink-0 bg-white p-0 cursor-pointer"
                    title="Crop or Mark Document"
                  >
                    <img
                      src={doc.preview}
                      alt="new doc"
                      className="w-full h-full object-cover"
                    />
                    <span className="absolute bottom-0.5 left-0.5 bg-blue-600 text-white text-[7px] font-bold px-1 rounded uppercase">
                      {doc.isEdited ? "Edited" : "New"}
                    </span>
                  </button>

                  <div className="flex-1 min-w-0">
                    <label className="block text-[9px] font-extrabold text-blue-600 uppercase tracking-widest mb-1">
                      Document Name
                    </label>
                    <input
                      type="text"
                      value={doc.name}
                      onChange={(e) => renameNewDoc(doc.id, e.target.value)}
                      placeholder="e.g. RC Front, NOC, Insurance..."
                      required
                      className="w-full px-3 py-2 rounded-lg bg-white border border-blue-200 focus:border-blue-500 outline-none text-sm font-bold text-slate-900"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() => setEditingTarget({ kind: "new", id: doc.id })}
                    className="w-8 h-8 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center border-none cursor-pointer shrink-0 hover:bg-blue-200"
                    title="Crop & Mark Document"
                  >
                    <Crop size={15} />
                  </button>

                  <button
                    type="button"
                    onClick={() => removeNewDoc(doc.id)}
                    className="w-8 h-8 rounded-lg bg-red-50 text-red-500 flex items-center justify-center border-none cursor-pointer shrink-0 hover:bg-red-100"
                  >
                    <X size={16} />
                  </button>
                </div>
              ))}
            </div>

            <div className="relative w-full py-4 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 flex flex-col items-center justify-center text-slate-500 hover:bg-slate-100 transition-colors cursor-pointer">
              <input
                type="file"
                multiple
                accept="image/*"
                onChange={handleAddDocs}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
              />
              <FileText size={20} className="mb-1 text-slate-400" />
              <span className="text-xs font-bold text-slate-600">
                + Add More Documents
              </span>
            </div>
          </div>

          {/* Section: Notes */}
          <div className="bg-white p-5 rounded-3xl shadow-sm border border-slate-100">
            <label className="block text-[10px] font-extrabold text-slate-500 uppercase tracking-widest mb-1.5">
              Internal Notes
            </label>
            <textarea
              name="notes"
              value={formData.notes || ""}
              onChange={handleChange}
              rows={3}
              placeholder="Any important repairs or details..."
              className="w-full px-4 py-3 rounded-xl bg-slate-50 border border-slate-200 outline-none text-sm font-bold resize-none focus:border-blue-500"
            />
          </div>

          {/* SAVE BUTTON */}
          <button
            type="submit"
            disabled={saving}
            className="w-full py-4 rounded-2xl bg-blue-600 text-white font-extrabold text-sm hover:bg-blue-700 transition-all shadow-xl shadow-blue-600/20 flex justify-center items-center gap-2 border-none cursor-pointer mt-4"
          >
            {saving ? (
              <Loader2 size={20} className="animate-spin" />
            ) : (
              <>
                <Save size={20} /> Save All Changes
              </>
            )}
          </button>
        </form>
      </div>

      {/* DOCUMENT CROP & MARKUP EDITOR */}
      <DocumentEditorModal
        isOpen={!!activeEditorDoc}
        imageSrc={activeEditorDoc?.src || ""}
        title={activeEditorDoc?.title || "Edit Document"}
        onClose={() => setEditingTarget(null)}
        onSave={handleSaveEditedDoc}
      />
    </div>
  );
}