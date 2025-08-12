import React, { useState, useEffect, createContext, useContext } from 'react';
import { motion } from 'framer-motion';
import {
  Plus,
  Edit3,
  Trash2,
  Star,
  MapPin,
  Upload,
  X,
  Save,
  AlertCircle,
  CheckCircle,
  Loader2,
  Image as ImageIcon
} from 'lucide-react';

// The following are mock components and services to make this code self-contained and runnable.

// AuthContext and useAuth hook are mocked for demonstration.
const AuthContext = createContext({
  user: {
    id: 'owner-123',
    role: 'facility_owner',
    name: 'John Doe'
  }
});
const useAuth = () => useContext(AuthContext);

// Mock UI Components
const Card3D = ({ children, className = '' }) => (
  <div className={`p-1 bg-gray-800/50 rounded-xl shadow-lg border border-gray-700/50 transform-gpu transition-all duration-300 hover:scale-[1.01] ${className}`}>
    {children}
  </div>
);

const Button3D = ({ children, onClick, variant = 'primary', size = 'md', className = '', disabled = false }) => {
  const baseClasses = 'relative inline-flex items-center justify-center font-bold overflow-hidden transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-cyan-500 rounded-lg';
  const colorClasses = variant === 'primary'
    ? 'bg-cyan-600 text-white hover:bg-cyan-700 active:bg-cyan-800'
    : 'bg-gray-700 text-gray-300 hover:bg-gray-600 active:bg-gray-800';
  const sizeClasses = size === 'sm' ? 'px-3 py-1 text-sm' : 'px-6 py-3';
  const disabledClasses = disabled ? 'opacity-50 cursor-not-allowed' : '';

  return (
    <button
      onClick={onClick}
      className={`${baseClasses} ${colorClasses} ${sizeClasses} ${disabledClasses} ${className}`}
      disabled={disabled}
    >
      {children}
    </button>
  );
};

const Modal = ({ isOpen, onClose, title, children, size = 'md' }) => {
  if (!isOpen) return null;

  const sizeClasses = size === 'lg' ? 'max-w-3xl' : 'max-w-lg';

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto flex items-center justify-center p-4 bg-black bg-opacity-70 backdrop-blur-sm">
      <div className={`relative w-full ${sizeClasses} p-6 bg-gray-900 rounded-2xl shadow-xl border border-gray-700/50 transform scale-100 opacity-100 transition-all duration-300`}>
        <div className="flex justify-between items-center pb-4 border-b border-gray-700 mb-6">
          <h3 className="text-2xl font-bold text-white">{title}</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-white transition-colors">
            <X className="w-6 h-6" />
          </button>
        </div>
        <div>
          {children}
        </div>
      </div>
    </div>
  );
};

// --- API and Image Generation Logic ---

/**
 * Simulates a call to an image generation model to create a new image.
 * Uses exponential backoff for retries.
 * @param {string} prompt The text prompt for the image generation.
 * @returns {Promise<string|null>} A promise that resolves with the base64 data URL of the generated image, or null on failure.
 */
const generateImage = async (prompt) => {
  const apiKey = "";
  const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/imagen-3.0-generate-002:predict?key=${apiKey}`;
  const payload = { instances: { prompt: prompt }, parameters: { "sampleCount": 1 } };
  const headers = { 'Content-Type': 'application/json' };

  let retryCount = 0;
  const maxRetries = 5;
  const initialDelay = 1000; // 1 second

  while (retryCount < maxRetries) {
    try {
      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: headers,
        body: JSON.stringify(payload)
      });

      if (response.status === 429) {
        const delay = initialDelay * Math.pow(2, retryCount);
        console.warn(`API rate limit exceeded. Retrying in ${delay / 1000} seconds...`);
        await new Promise(resolve => setTimeout(resolve, delay));
        retryCount++;
        continue;
      }

      if (!response.ok) {
        throw new Error(`API call failed with status: ${response.status}`);
      }

      const result = await response.json();
      if (result.predictions && result.predictions.length > 0 && result.predictions[0].bytesBase64Encoded) {
        const base64Data = result.predictions[0].bytesBase64Encoded;
        return `data:image/png;base64,${base64Data}`;
      } else {
        console.error("API response structure is unexpected or content is missing.");
        return null;
      }
    } catch (error) {
      console.error('Error generating image:', error);
      return null;
    }
  }

  console.error("Max retries exceeded for image generation.");
  return null;
};

const mockFacilities = [
  {
    _id: '1',
    name: 'City Sports Arena',
    description: 'A state-of-the-art sports arena with multiple courts.',
    location: { address: '123 Sport St', city: 'Metropolis', state: 'CA', zipCode: '90210' },
    sports: ['Basketball', 'Volleyball', 'Futsal'],
    amenities: ['Parking', 'Locker Rooms', 'Cafeteria'],
    images: [{ url: 'https://placehold.co/400x300/2563EB/D1D5DB?text=Basketball', description: 'Main court', isPrimary: true }],
    priceRange: { min: 50, max: 150, currency: '$' },
    rating: { average: 4.5, count: 128 },
    status: 'approved',
    isActive: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    _id: '2',
    name: 'Riverside Tennis Club',
    description: 'Beautiful outdoor tennis courts by the river.',
    location: { address: '456 River Rd', city: 'Metropolis', state: 'CA', zipCode: '90210' },
    sports: ['Tennis'],
    amenities: ['Pro Shop', 'Equipment Rental'],
    images: [{ url: 'https://placehold.co/400x300/0891B2/D1D5DB?text=Tennis+Court', description: 'Tennis court', isPrimary: true }],
    priceRange: { min: 30, max: 80, currency: '$' },
    rating: { average: 4.8, count: 75 },
    status: 'pending',
    isActive: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
];

const apiService = {
  getMyFacilities: () => new Promise(resolve => {
    setTimeout(() => {
      resolve({ success: true, data: { facilities: mockFacilities } });
    }, 1000);
  }),
  createFacility: (data) => new Promise(resolve => {
    setTimeout(() => {
      console.log('Creating facility:', data);
      const newFacility = { ...data, _id: Date.now().toString(), status: 'pending', rating: { average: 0, count: 0 } };
      mockFacilities.push(newFacility);
      resolve({ success: true, message: 'Facility created successfully' });
    }, 1500);
  }),
  updateFacility: (id, data) => new Promise(resolve => {
    setTimeout(() => {
      console.log(`Updating facility ${id}:`, data);
      const index = mockFacilities.findIndex(f => f._id === id);
      if (index !== -1) {
        mockFacilities[index] = { ...mockFacilities[index], ...data, status: 'pending' };
      }
      resolve({ success: true, message: 'Facility updated successfully' });
    }, 1500);
  }),
  deleteFacility: (id) => new Promise(resolve => {
    setTimeout(() => {
      console.log(`Deleting facility ${id}`);
      const index = mockFacilities.findIndex(f => f._id === id);
      if (index !== -1) {
        mockFacilities.splice(index, 1);
      }
      resolve({ success: true, message: 'Facility deleted successfully' });
    }, 1500);
  }),
  // This is the updated function to use the image generation API
  uploadFacilityImages: async (files) => {
    const images = [];
    const imagePromises = Array.from(files).map(async (file) => {
      // Simulate generating a new image for each uploaded file
      const prompt = `A high-quality photo of a modern sports facility related to ${file.name}`;
      const imageUrl = await generateImage(prompt);
      if (imageUrl) {
        return {
          url: imageUrl,
          description: file.name // Keep the original name for the description
        };
      }
      return null;
    });

    const generatedImages = await Promise.all(imagePromises);
    const validImages = generatedImages.filter(img => img !== null);
    
    if (validImages.length > 0) {
      return { success: true, data: { files: validImages } };
    } else {
      return { success: false, message: 'Failed to upload images' };
    }
  }
};


interface Facility {
  _id: string;
  name: string;
  description: string;
  location: {
    address: string;
    city: string;
    state?: string;
    zipCode?: string;
  };
  sports: string[];
  amenities: string[];
  images: Array<{
    url: string;
    description?: string;
    isPrimary: boolean;
  }>;
  priceRange: {
    min: number;
    max: number;
    currency: string;
  };
  rating: {
    average: number;
    count: number;
  };
  status: 'pending' | 'approved' | 'rejected' | 'suspended';
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

interface FormData {
  name: string;
  description: string;
  location: {
    address: string;
    city: string;
    state: string;
    zipCode: string;
  };
  sports: string[];
  amenities: string[];
  images: Array<{
    url: string;
    description?: string;
    isPrimary: boolean;
  }>;
  priceRange: {
    min: number;
    max: number;
  };
}

const App: React.FC = () => {
  const { user } = useAuth();
  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedFacility, setSelectedFacility] = useState<Facility | null>(null);
  const [formData, setFormData] = useState<FormData>({
    name: '',
    description: '',
    location: {
      address: '',
      city: '',
      state: '',
      zipCode: ''
    },
    sports: [],
    amenities: [],
    images: [],
    priceRange: {
      min: 0,
      max: 0
    }
  });
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [message, setMessage] = useState({ text: '', type: 'info' });
  const [uploadingImages, setUploadingImages] = useState(false);

  const availableSports = ['Basketball', 'Tennis', 'Badminton', 'Volleyball', 'Futsal', 'Squash', 'Table Tennis', 'Swimming', 'Gym'];
  const availableAmenities = ['Parking', 'Locker Rooms', 'Cafeteria', 'Pro Shop', 'WiFi', 'Equipment Rental', 'Shower', 'Air Conditioning', 'Lighting'];

  useEffect(() => {
    loadFacilities();
  }, []);

  const loadFacilities = async () => {
    try {
      setIsLoading(true);
      const response = await apiService.getMyFacilities();
      if (response.success) {
        setFacilities(response.data.facilities);
      }
    } catch (error) {
      console.error('Failed to load facilities:', error);
      setMessage({ text: 'Failed to load facilities', type: 'error' });
    } finally {
      setIsLoading(false);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    console.log(e.target.name, e.target.value);
    setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
    console.log(formData);
  };

  const handleLocationChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      location: { ...prev.location, [name]: value },
    }));
  };

  const handlePriceRangeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    const field = name.replace('price', '').toLowerCase();
    setFormData(prev => ({
      ...prev,
      priceRange: {
        ...prev.priceRange,
        [field]: parseFloat(value) || 0,
      },
    }));
  };

  const handleArrayChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: prev[field].includes(value)
        ? prev[field].filter(item => item !== value)
        : [...prev[field], value]
    }));
  };

  const handleImageUpload = async (files) => {
    try {
      setUploadingImages(true);
      setMessage({ text: 'Generating image...', type: 'info' });
      
      const response = await apiService.uploadFacilityImages(files);

      if (response.success) {
        const newImages = response.data.files.map((file, index) => ({
          url: file.url,
          description: file.description,
          isPrimary: index === 0 && formData.images.length === 0
        }));
        
        setFormData(prev => ({
          ...prev,
          images: [...prev.images, ...newImages]
        }));
        
        setMessage({ text: 'Images uploaded and processed successfully!', type: 'success' });
      } else {
        setMessage({ text: response.message || 'Failed to upload images', type: 'error' });
      }
    } catch (error) {
      console.error('Image upload error:', error);
      setMessage({ text: error.message || 'Failed to upload images', type: 'error' });
    } finally {
      setUploadingImages(false);
    }
  };

  const removeImage = (index) => {
    setFormData(prev => ({
      ...prev,
      images: prev.images.filter((_, i) => i !== index)
    }));
  };

  const setPrimaryImage = (index) => {
    setFormData(prev => ({
      ...prev,
      images: prev.images.map((img, i) => ({
        ...img,
        isPrimary: i === index
      }))
    }));
  };

  const handleEdit = (facility) => {
    setSelectedFacility(facility);
    setFormData({
      name: facility.name,
      description: facility.description,
      location: facility.location,
      sports: facility.sports,
      amenities: facility.amenities,
      images: facility.images,
      priceRange: facility.priceRange
    });
    setShowEditModal(true);
  };
  
  const handleDelete = async () => {
    if (!selectedFacility) return;
    try {
      setIsSubmitting(true);
      setMessage({ text: '', type: 'info' });
      const response = await apiService.deleteFacility(selectedFacility._id);
      if (response.success) {
        setMessage({ text: 'Facility deleted successfully', type: 'success' });
        setShowDeleteModal(false);
        resetForm();
        await loadFacilities();
      } else {
        setMessage({ text: response.message || 'Failed to delete facility', type: 'error' });
      }
    } catch (error) {
      console.error('Delete facility error:', error);
      setMessage({ text: error.message || 'Failed to delete facility', type: 'error' });
    } finally {
      setIsSubmitting(false);
    }
  }

  const resetForm = () => {
    setFormData({
      name: '',
      description: '',
      location: {
        address: '',
        city: '',
        state: '',
        zipCode: ''
      },
      sports: [],
      amenities: [],
      images: [],
      priceRange: {
        min: 0,
        max: 0
      }
    });
    setSelectedFacility(null);
  };

  const handleSave = async () => {
    try {
      setIsSubmitting(true);
      setMessage({ text: '', type: 'info' });

      if (!formData.name.trim() || !formData.description.trim() || !formData.location.address.trim() || !formData.location.city.trim() || formData.sports.length === 0 || formData.images.length === 0 || formData.priceRange.min <= 0 || formData.priceRange.max <= 0 || formData.priceRange.min >= formData.priceRange.max) {
        setMessage({ text: 'Please fill in all required fields and ensure valid prices.', type: 'error' });
        setIsSubmitting(false);
        return;
      }

      let response;
      if (selectedFacility) {
        response = await apiService.updateFacility(selectedFacility._id, formData);
      } else {
        response = await apiService.createFacility(formData);
      }

      if (response.success) {
        setMessage({ 
          text: selectedFacility ? 'Facility updated successfully' : 'Facility created successfully. It will be reviewed by administrators.', 
          type: 'success' 
        });
        setShowAddModal(false);
        setShowEditModal(false);
        resetForm();
        await loadFacilities();
      } else {
        setMessage({ text: response.message || 'Failed to save facility', type: 'error' });
      }
    } catch (error) {
      console.error('Save facility error:', error);
      setMessage({ text: error.message || 'Failed to save facility', type: 'error' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'approved':
        return 'bg-green-500/20 text-green-400 border-green-500/30';
      case 'pending':
        return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30';
      case 'rejected':
        return 'bg-red-500/20 text-red-400 border-red-500/30';
      case 'suspended':
        return 'bg-orange-500/20 text-orange-400 border-orange-500/30';
      default:
        return 'bg-gray-500/20 text-gray-400 border-gray-500/30';
    }
  };

  const FacilityForm = () => (
    <div className="space-y-6 max-h-[70vh] overflow-y-auto pr-2">
      {message.text && (
        <div className={`p-3 rounded-lg flex items-center gap-2 ${
          message.type === 'success' ? 'bg-green-500/20 text-green-400' :
          message.type === 'error' ? 'bg-red-500/20 text-red-400' :
          'bg-cyan-500/20 text-cyan-400'
        }`}>
          {message.type === 'success' && <CheckCircle className="w-4 h-4" />}
          {message.type === 'error' && <AlertCircle className="w-4 h-4" />}
          {message.text}
        </div>
      )}

      <form   method="post">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

        <div>
          <label className="block text-sm font-medium text-gray-300 mb-2">Facility Name </label>
          <input
            type="text"
            name="name"
            value=""
            placeholder="Enter facility name"
            required
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-300 mb-2">City *</label>
          <input
            type="text"
            name="city"
            value={formData.location.city}
            onChange={handleLocationChange}
            className="w-full px-3 py-2 bg-gray-800/50 border border-gray-600/50 rounded-lg text-white placeholder-gray-400 focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20 transition-all duration-300"
            placeholder="Enter city"
            required
          />
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-300 mb-2">Address *</label>
        <input
          type="text"
          name="address"
          value={formData.location.address}
          onChange={handleLocationChange}
          className="w-full px-3 py-2 bg-gray-800/50 border border-gray-600/50 rounded-lg text-white placeholder-gray-400 focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20 transition-all duration-300"
          placeholder="Enter full address"
          required
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-300 mb-2">State</label>
          <input
            type="text"
            name="state"
            value={formData.location.state}
            onChange={handleLocationChange}
            className="w-full px-3 py-2 bg-gray-800/50 border border-gray-600/50 rounded-lg text-white placeholder-gray-400 focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20 transition-all duration-300"
            placeholder="Enter state"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-300 mb-2">ZIP Code</label>
          <input
            type="text"
            name="zipCode"
            value={formData.location.zipCode}
            onChange={handleLocationChange}
            className="w-full px-3 py-2 bg-gray-800/50 border border-gray-600/50 rounded-lg text-white placeholder-gray-400 focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20 transition-all duration-300"
            placeholder="Enter ZIP code"
          />
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-300 mb-2">Description *</label>
        <textarea
          name="description"
          value={formData.description}
          onChange={handleInputChange}
          rows={3}
          className="w-full px-3 py-2 bg-gray-800/50 border border-gray-600/50 rounded-lg text-white placeholder-gray-400 focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20 transition-all duration-300"
          placeholder="Describe your facility"
          required
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-300 mb-2">Min Price ($/hr) *</label>
          <input
            type="number"
            name="priceMin"
            value={formData.priceRange.min || ''}
            onChange={handlePriceRangeChange}
            min="1"
            className="w-full px-3 py-2 bg-gray-800/50 border border-gray-600/50 rounded-lg text-white placeholder-gray-400 focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20 transition-all duration-300"
            placeholder="Min price"
            required
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-300 mb-2">Max Price ($/hr) *</label>
          <input
            type="number"
            name="priceMax"
            value={formData.priceRange.max || ''}
            onChange={handlePriceRangeChange}
            min="1"
            className="w-full px-3 py-2 bg-gray-800/50 border border-gray-600/50 rounded-lg text-white placeholder-gray-400 focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20 transition-all duration-300"
            placeholder="Max price"
            required
          />
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-300 mb-2">Available Sports *</label>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
          {availableSports.map((sport) => (
            <label key={sport} className="flex items-center space-x-2 cursor-pointer">
              <input
                type="checkbox"
                checked={formData.sports.includes(sport)}
                onChange={() => handleArrayChange('sports', sport)}
                className="rounded border-gray-600 bg-gray-800 text-cyan-500 focus:ring-cyan-500"
              />
              <span className="text-gray-300 text-sm">{sport}</span>
             </label>
          ))}
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-300 mb-2">Amenities</label>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
          {availableAmenities.map((amenity) => (
            <label key={amenity} className="flex items-center space-x-2 cursor-pointer">
              <input
                type="checkbox"
                checked={formData.amenities.includes(amenity)}
                onChange={() => handleArrayChange('amenities', amenity)}
                className="rounded border-gray-600 bg-gray-800 text-cyan-500 focus:ring-cyan-500"
              />
              <span className="text-gray-300 text-sm">{amenity}</span>
            </label>
          ))}
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-300 mb-2">Images *</label>
        
        {/* Image Upload */}
        <div className="border-2 border-dashed border-gray-600 rounded-lg p-4 text-center mb-4">
          <Upload className="w-8 h-8 text-gray-400 mx-auto mb-2" />
          <p className="text-gray-400 text-sm mb-2">Click to upload images or drag and drop</p>
          <p className="text-gray-500 text-xs mb-3">PNG, JPG up to 10MB each</p>
          <input
            type="file"
            multiple
            accept="image/*"
            onChange={(e) => e.target.files && handleImageUpload(e.target.files)}
            className="hidden"
            id="imageUpload"
            disabled={uploadingImages}
          />
          <label 
            htmlFor="imageUpload" 
            className="cursor-pointer inline-block px-4 py-2 bg-cyan-600 text-white rounded-lg hover:bg-cyan-700 transition-colors duration-200"
          >
            Choose Images
          </label>
        </div>

        {/* Image Preview */}
        {uploadingImages && (
            <div className="flex items-center justify-center p-4">
              <Loader2 className="w-6 h-6 animate-spin text-cyan-400 mr-2" />
              <span className="text-cyan-400">Generating image...</span>
            </div>
        )}
        {formData.images.length > 0 && (
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            {formData.images.map((image, index) => (
              <div key={index} className="relative">
                <img
                  src={image.url}
                  alt={`Facility ${index + 1}`}
                  className="w-full h-24 object-cover rounded-lg"
                  onError={(e) => {
                    e.currentTarget.src = 'https://placehold.co/400x300/1F2937/D1D5DB?text=No+Image';
                  }}
                />
                <div className="absolute top-1 right-1 flex space-x-1">
                  <button
                    type="button"
                    onClick={() => setPrimaryImage(index)}
                    className={`p-1 rounded text-xs ${
                      image.isPrimary 
                        ? 'bg-green-500 text-white' 
                        : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                    }`}
                  >
                    {image.isPrimary ? 'Primary' : 'Set Primary'}
                  </button>
                  <button
                    type="button"
                    onClick={() => removeImage(index)}
                    className="p-1 bg-red-500 text-white rounded hover:bg-red-600"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              </div>
            ))}
          </div>

        )}
      </div>

      <div className="flex space-x-4 pt-4">
        <Button3D
          variant="secondary"
          className="flex-1"
          onClick={() => {
            setShowAddModal(false);
            setShowEditModal(false);
            resetForm();
          }}
          disabled={isSubmitting}
        >
          Cancel
        </Button3D>
        <Button3D 
          className="flex-1" 
          onClick={handleSave}
          disabled={isSubmitting || uploadingImages}
        >
          {isSubmitting ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
          {isSubmitting ? 'Saving...' : 'Save Facility'}
        </Button3D>
      </div>
    </form>
    </div>
  );

  if (!user || user.role !== 'facility_owner') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-black flex items-center justify-center">
        <div className="text-white text-xl">Access denied. Facility owner account required.</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-black pt-20 font-inter">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="mb-8"
        >
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <h1 className="text-3xl md:text-4xl font-bold text-white mb-2">
                My Facilities
              </h1>
              <p className="text-gray-400">
                Manage your sports facilities and their details
              </p>
            </div>
            <Button3D onClick={() => {
              setMessage({ text: '', type: 'info' });
              resetForm();
              setShowAddModal(true);
            }}>
              <Plus className="w-4 h-4 mr-2" />
              Add Facility
            </Button3D>
          </div>
        </motion.div>

        {/* Global Messages */}
        {message.text && !showAddModal && !showEditModal && !showDeleteModal && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className={`p-4 mb-6 rounded-lg flex items-center gap-2 ${
              message.type === 'success' ? 'bg-green-500/20 text-green-400' :
              message.type === 'error' ? 'bg-red-500/20 text-red-400' :
              'bg-cyan-500/20 text-cyan-400'
            }`}
          >
            {message.type === 'success' && <CheckCircle className="w-5 h-5" />}
            {message.type === 'error' && <AlertCircle className="w-5 h-5" />}
            {message.text}
          </motion.div>
        )}

        {/* Loading State */}
        {isLoading && (
          <div className="text-center py-12 flex flex-col items-center justify-center">
            <Loader2 className="w-8 h-8 text-cyan-500 animate-spin mb-4" />
            <div className="text-gray-400">Loading facilities...</div>
          </div>
        )}

        {/* Facilities Grid */}
        {!isLoading && facilities.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
          >
            {facilities.map((facility, index) => (
              <motion.div
                key={facility._id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: index * 0.1 }}
              >
                <Card3D className="overflow-hidden">
                  <div className="relative h-48">
                    <img
                      src={facility.images.find(img => img.isPrimary)?.url || facility.images[0]?.url || 'https://placehold.co/400x300/1F2937/D1D5DB?text=No+Image'}
                      alt={facility.name}
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        e.currentTarget.src = 'https://placehold.co/400x300/1F2937/D1D5DB?text=No+Image';
                      }}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                    <div className="absolute top-3 right-3">
                      <div className={`px-2 py-1 rounded-full border text-xs font-medium ${getStatusColor(facility.status)}`}>
                        {facility.status}
                      </div>
                    </div>
                    <div className="absolute bottom-3 left-3 right-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-1">
                          <Star className="w-4 h-4 text-yellow-400 fill-current" />
                          <span className="text-white font-medium">{facility.rating.average.toFixed(1)}</span>
                          <span className="text-gray-300 text-sm">({facility.rating.count})</span>
                        </div>
                        <span className="text-cyan-400 font-medium">
                          ${facility.priceRange.min}-{facility.priceRange.max}/hr
                        </span>
                      </div>
                    </div>
                  </div>
                  
                  <div className="p-6">
                    <h3 className="text-xl font-bold text-white mb-2">{facility.name}</h3>
                    <div className="flex items-center text-gray-400 mb-3">
                      <MapPin className="w-4 h-4 mr-1" />
                      <span className="text-sm">{facility.location.city}</span>
                    </div>
                    <p className="text-gray-400 text-sm mb-4 line-clamp-2">{facility.description}</p>
                    <div className="flex gap-2">
                      <Button3D
                        variant="secondary"
                        size="sm"
                        onClick={() => handleEdit(facility)}
                        className="flex-1"
                      >
                        <Edit3 className="w-4 h-4 mr-2" />
                        Edit
                      </Button3D>
                      <Button3D
                        variant="secondary"
                        size="sm"
                        className="flex-1 bg-red-600/30 text-red-400 border-red-600/50 hover:bg-red-600 hover:text-white"
                        onClick={() => {
                          setSelectedFacility(facility);
                          setShowDeleteModal(true);
                        }}
                      >
                        <Trash2 className="w-4 h-4 mr-2" />
                        Delete
                      </Button3D>
                    </div>
                  </div>
                </Card3D>
              </motion.div>
            ))}
          </motion.div>
        )}

        {/* Empty State */}
        {!isLoading && facilities.length === 0 && (
          <div className="text-center py-20">
            <ImageIcon className="w-16 h-16 text-gray-600 mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-gray-400">No Facilities Found</h2>
            <p className="text-gray-500 mt-2">Add your first facility to get started.</p>
          </div>
        )}

      </div>

      {/* Add Facility Modal */}
      <Modal 
        isOpen={showAddModal} 
        onClose={() => { 
          setShowAddModal(false); 
          resetForm();
          setMessage({ text: '', type: 'info' });
        }} 
        title="Add New Facility" 
        size="lg"
      >
        <FacilityForm />
      </Modal>

      {/* Edit Facility Modal */}
      <Modal 
        isOpen={showEditModal} 
        onClose={() => { 
          setShowEditModal(false); 
          resetForm();
          setMessage({ text: '', type: 'info' });
        }} 
        title={`Edit: ${selectedFacility?.name || ''}`} 
        size="lg"
      >
        <FacilityForm />
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={showDeleteModal}
        onClose={() => {
          setShowDeleteModal(false);
          setSelectedFacility(null);
        }}
        title="Delete Facility"
        size="sm"
      >
        <p className="text-gray-300 mb-6">
          Are you sure you want to delete the facility "<span className="font-bold text-white">{selectedFacility?.name}</span>"? This action cannot be undone.
        </p>
        <div className="flex justify-end space-x-4">
          <Button3D
            variant="secondary"
            onClick={() => setShowDeleteModal(false)}
            disabled={isSubmitting}
          >
            Cancel
          </Button3D>
          <Button3D
            variant="primary"
            onClick={handleDelete}
            className="bg-red-600 hover:bg-red-700 active:bg-red-800"
            disabled={isSubmitting}
          >
            {isSubmitting ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Trash2 className="w-4 h-4 mr-2" />}
            {isSubmitting ? 'Deleting...' : 'Confirm Delete'}
          </Button3D>
        </div>
      </Modal>
    </div>
  );
};

export default App;
