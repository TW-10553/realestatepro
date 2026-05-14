import { create } from 'zustand'
import { PropertyDocument } from '../types'
import { mockDocuments } from '../mock'

interface DocumentStore {
  documents: PropertyDocument[]
  addDocument: (d: Omit<PropertyDocument, 'id'>) => void
  deleteDocument: (id: string) => void
  getByProperty: (propertyId: string) => PropertyDocument[]
}

export const useDocumentStore = create<DocumentStore>((set, get) => ({
  documents: mockDocuments,

  addDocument: (d) => {
    const id = `doc-${Date.now()}`
    set(state => ({ documents: [...state.documents, { ...d, id }] }))
  },

  deleteDocument: (id) => {
    set(state => ({ documents: state.documents.filter(d => d.id !== id) }))
  },

  getByProperty: (propertyId) =>
    get().documents
      .filter(d => d.propertyId === propertyId)
      .sort((a, b) => b.uploadDate.localeCompare(a.uploadDate)),
}))
