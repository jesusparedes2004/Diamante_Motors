import React, { useState } from 'react';
import { X } from 'lucide-react';
import { crearTecnico } from '../../api/tecnicos';
import './NuevoTecnicoModal.css';

const NuevoTecnicoModal = ({ isOpen, onClose, onSuccess }) => {
  console.log('NuevoTecnicoModal renderizado - isOpen:', isOpen);
  
  const [formData, setFormData] = useState({
    nombre: '',
    apellidoPaterno: '',
    apellidoMaterno: '',
    email: '',
    telefono: '',
    nivel_tecnico: '',
    especialidad: '',
    password: ''
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    // Validaciones
    if (!formData.nombre.trim()) {
      setError('El nombre es obligatorio');
      setLoading(false);
      return;
    }

    if (!formData.apellidoPaterno.trim()) {
      setError('El apellido paterno es obligatorio');
      setLoading(false);
      return;
    }

    if (!formData.email.trim() || !formData.email.includes('@')) {
      setError('Ingresa un email válido');
      setLoading(false);
      return;
    }

    if (!formData.nivel_tecnico) {
      setError('Selecciona un nivel técnico');
      setLoading(false);
      return;
    }

    if (!formData.password || formData.password.length < 6) {
      setError('La contraseña debe tener al menos 6 caracteres');
      setLoading(false);
      return;
    }

    try {
      // Enviar campos separados a la nueva tabla tecnico
      const nuevoTecnico = {
        nombre: formData.nombre,
        apellido_paterno: formData.apellidoPaterno,
        apellido_materno: formData.apellidoMaterno || null,
        email: formData.email,
        telefono: formData.telefono || null,
        nivel_tecnico: formData.nivel_tecnico,
        especialidad: formData.especialidad || null,
        password: formData.password
      };

      await crearTecnico(nuevoTecnico);
      
      // Limpiar formulario
      setFormData({
        nombre: '',
        apellidoPaterno: '',
        apellidoMaterno: '',
        email: '',
        telefono: '',
        nivel_tecnico: '',
        especialidad: '',
        password: ''
      });
      
      onSuccess();
      onClose();
    } catch (err) {
      console.error('Error al crear técnico:', err);
      setError(err.response?.data?.error || 'Error al crear el técnico. Intenta de nuevo.');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="modal-overlay">
      <div className="modal-container">
        {/* Header */}
        <div className="modal-header">
          <h2>Nuevo Técnico</h2>
          <button
            onClick={onClose}
            className="close-button"
            type="button"
            disabled={loading}
          >
            <X size={24} />
          </button>
        </div>

        {/* Form */}
        <form id="formNuevoTecnico" onSubmit={handleSubmit} className="modal-body">
          {error && (
            <div className="error-message">
              {error}
            </div>
          )}

          {/* Información Personal */}
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="nombre">
                Nombre(s) <span className="required">*</span>
              </label>
              <input
                type="text"
                id="nombre"
                name="nombre"
                value={formData.nombre}
                onChange={handleChange}
                placeholder="Ej: Juan Carlos"
                required
                disabled={loading}
              />
            </div>

            <div className="form-group">
              <label htmlFor="apellidoPaterno">
                Apellido Paterno <span className="required">*</span>
              </label>
              <input
                type="text"
                id="apellidoPaterno"
                name="apellidoPaterno"
                value={formData.apellidoPaterno}
                onChange={handleChange}
                placeholder="Ej: Pérez"
                required
                disabled={loading}
              />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="apellidoMaterno">
              Apellido Materno
            </label>
            <input
              type="text"
              id="apellidoMaterno"
              name="apellidoMaterno"
              value={formData.apellidoMaterno}
              onChange={handleChange}
              placeholder="Ej: Martínez"
              disabled={loading}
            />
          </div>

          {/* Información de Contacto */}
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="email">
                Email <span className="required">*</span>
              </label>
              <input
                type="email"
                id="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="tecnico@diamantemotors.com"
                required
                disabled={loading}
              />
            </div>

            <div className="form-group">
              <label htmlFor="telefono">
                Teléfono
              </label>
              <input
                type="tel"
                id="telefono"
                name="telefono"
                value={formData.telefono}
                onChange={handleChange}
                placeholder="1234567890"
                disabled={loading}
              />
            </div>
          </div>

          {/* Información Técnica */}
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="nivel_tecnico">
                Nivel Técnico <span className="required">*</span>
              </label>
              <select
                id="nivel_tecnico"
                name="nivel_tecnico"
                value={formData.nivel_tecnico}
                onChange={handleChange}
                required
                disabled={loading}
              >
                <option value="">Seleccionar nivel...</option>
                <option value="A">A - Senior (Alta complejidad)</option>
                <option value="B">B - Intermedio (Complejidad media)</option>
                <option value="C">C - Junior (Tareas básicas)</option>
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="especialidad">
                Especialidad
              </label>
              <input
                type="text"
                id="especialidad"
                name="especialidad"
                value={formData.especialidad}
                onChange={handleChange}
                placeholder="Ej: Motor, Transmisión, Eléctrico"
                disabled={loading}
              />
            </div>
          </div>

          {/* Seguridad */}
          <div className="form-group">
            <label htmlFor="password">
              Contraseña <span className="required">*</span>
            </label>
            <input
              type="password"
              id="password"
              name="password"
              value={formData.password}
              onChange={handleChange}
              placeholder="Mínimo 6 caracteres"
              required
              minLength={6}
              disabled={loading}
            />
          </div>

        </form>
        
        {/* Botones */}
        <div className="modal-footer">
          <button
            type="button"
            onClick={onClose}
            className="btn-cancel"
            disabled={loading}
          >
            Cancelar
          </button>
          <button
            type="submit"
            form="formNuevoTecnico"
            className="btn-submit"
            disabled={loading}
          >
            {loading ? 'Creando...' : 'Crear Técnico'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default NuevoTecnicoModal;
