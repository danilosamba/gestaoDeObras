import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { IFCLoader } from 'web-ifc-three/IFCLoader';
import { Box, Loader2, Maximize2, Minimize2, MousePointer2, Rotate3D, ZoomIn, ChevronRight, ChevronDown, Folder, File, Search, Layers, Info } from 'lucide-react';
import { getIFCFromDB } from '../../../lib/indexedDB';

interface BIM3DTabProps {
  orcamento: any;
}

interface TreeItem {
  id: string;
  label: string;
  type: 'project' | 'building' | 'storey' | 'element' | 'category';
  children?: TreeItem[];
  isOpen?: boolean;
}

export default function BIM3DTab({ orcamento }: BIM3DTabProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const [isImported, setIsImported] = useState(false);
  const [loading, setLoading] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [activeSidebarTab, setActiveSidebarTab] = useState<'tree' | 'props'>('tree');
  
  // Project Tree State
  const [treeData, setTreeData] = useState<TreeItem[]>([
    {
      id: 'proj-1',
      label: 'PFMF-25-ARQ-PL-R00',
      type: 'project',
      isOpen: true,
      children: [
        {
          id: 'build-1',
          label: 'Edifício Principal',
          type: 'building',
          isOpen: true,
          children: [
            {
              id: 'storey-0',
              label: 'Pavimento Térreo',
              type: 'storey',
              children: [
                { id: 'cat-1', label: 'Paredes', type: 'category', children: [
                  { id: 'el-1', label: 'Parede Externa [2341]', type: 'element' },
                  { id: 'el-2', label: 'Parede Interna [2342]', type: 'element' },
                ]},
                { id: 'cat-2', label: 'Pilares', type: 'category', children: [
                  { id: 'el-3', label: 'Pilar P1 [4521]', type: 'element' },
                  { id: 'el-4', label: 'Pilar P2 [4522]', type: 'element' },
                ]},
                { id: 'cat-3', label: 'Lajes', type: 'category', children: [
                  { id: 'el-5', label: 'Laje Piso [8821]', type: 'element' },
                ]},
              ]
            },
            {
              id: 'storey-1',
              label: '1º Pavimento',
              type: 'storey',
              children: [
                { id: 'cat-4', label: 'Vigas', type: 'category', children: [
                  { id: 'el-6', label: 'Viga V1 [3321]', type: 'element' },
                ]},
                { id: 'cat-5', label: 'Lajes', type: 'category', children: [
                  { id: 'el-7', label: 'Laje Cobertura [8822]', type: 'element' },
                ]},
              ]
            }
          ]
        }
      ]
    }
  ]);

  const toggleTreeNode = (id: string) => {
    const updateTree = (items: TreeItem[]): TreeItem[] => {
      return items.map(item => {
        if (item.id === id) {
          return { ...item, isOpen: !item.isOpen };
        }
        if (item.children) {
          return { ...item, children: updateTree(item.children) };
        }
        return item;
      });
    };
    setTreeData(updateTree(treeData));
  };

  const toggleFullscreen = () => {
    if (!isFullscreen) {
      if (wrapperRef.current?.requestFullscreen) {
        wrapperRef.current.requestFullscreen();
      }
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen();
      }
    }
  };

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  useEffect(() => {
    const imported = localStorage.getItem(`bim_imported_${orcamento.id}`) === 'true';
    setIsImported(imported);
    
    if (imported) {
      const timer = setTimeout(() => setLoading(false), 1500);
      return () => clearTimeout(timer);
    } else {
      setLoading(false);
    }
  }, [orcamento.id]);

  useEffect(() => {
    if (!isImported || loading || !containerRef.current) return;

    // Three.js Setup
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xf1f5f9);

    const camera = new THREE.PerspectiveCamera(75, containerRef.current.clientWidth / containerRef.current.clientHeight, 0.1, 1000);
    camera.position.set(15, 12, 15);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(containerRef.current.clientWidth, containerRef.current.clientHeight);
    containerRef.current.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;

    // Lights
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.7);
    scene.add(ambientLight);

    const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
    directionalLight.position.set(10, 20, 15);
    directionalLight.castShadow = true;
    scene.add(directionalLight);

    // Grid Helper
    const gridHelper = new THREE.GridHelper(50, 50, 0xcbd5e1, 0xe2e8f0);
    scene.add(gridHelper);

    // Load IFC File
    let ifcModel: any = null;
    const ifcLoader = new IFCLoader();
    ifcLoader.ifcManager.setWasmPath('https://unpkg.com/web-ifc@0.0.39/');

    getIFCFromDB(orcamento.id).then(file => {
      if (file) {
        const url = URL.createObjectURL(file);
        ifcLoader.load(url, (model) => {
          ifcModel = model;
          scene.add(model);
          
          // Center model
          model.geometry.computeBoundingBox();
          const boundingBox = model.geometry.boundingBox;
          if (boundingBox) {
            const center = new THREE.Vector3();
            boundingBox.getCenter(center);
            model.position.sub(center);
            
            // Adjust camera
            const size = new THREE.Vector3();
            boundingBox.getSize(size);
            const maxDim = Math.max(size.x, size.y, size.z);
            camera.position.set(maxDim, maxDim, maxDim);
            camera.lookAt(0, 0, 0);
            controls.target.set(0, 0, 0);
          }
        });
      } else {
        // Fallback to mock building if no file found in DB
        const materials = {
          concrete: new THREE.MeshStandardMaterial({ color: 0x94a3b8 }),
          darkConcrete: new THREE.MeshStandardMaterial({ color: 0x475569 }),
          glass: new THREE.MeshStandardMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.4 }),
          metal: new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.8, roughness: 0.2 }),
          grass: new THREE.MeshStandardMaterial({ color: 0x15803d }),
        };

        const buildBuilding = () => {
          const group = new THREE.Group();

          // Site/Ground
          const ground = new THREE.Mesh(new THREE.BoxGeometry(25, 0.2, 20), materials.grass);
          ground.position.y = -0.1;
          group.add(ground);

          // Foundation/Pavement
          const pavement = new THREE.Mesh(new THREE.BoxGeometry(16, 0.4, 12), materials.darkConcrete);
          pavement.position.y = 0.2;
          group.add(pavement);

          // Floors
          for (let floor = 0; floor < 2; floor++) {
            const floorY = floor * 3.5 + 0.4;
            
            // Slab
            const slab = new THREE.Mesh(new THREE.BoxGeometry(14, 0.3, 10), materials.concrete);
            slab.position.y = floorY;
            group.add(slab);

            // Pillars
            const pillarGeo = new THREE.BoxGeometry(0.4, 3.5, 0.4);
            const pillarPositions = [
              [-6.8, -4.8], [6.8, -4.8], [-6.8, 4.8], [6.8, 4.8],
              [0, -4.8], [0, 4.8], [-6.8, 0], [6.8, 0]
            ];
            
            pillarPositions.forEach(([x, z]) => {
              const pillar = new THREE.Mesh(pillarGeo, materials.concrete);
              pillar.position.set(x, floorY + 1.75, z);
              group.add(pillar);
            });

            // Walls (Partial for visualization)
            const wallGeoSide = new THREE.BoxGeometry(0.2, 3.2, 10);
            const wallLeft = new THREE.Mesh(wallGeoSide, materials.concrete);
            wallLeft.position.set(-6.9, floorY + 1.6, 0);
            group.add(wallLeft);

            const wallGeoBack = new THREE.BoxGeometry(14, 3.2, 0.2);
            const wallBack = new THREE.Mesh(wallGeoBack, materials.concrete);
            wallBack.position.set(0, floorY + 1.6, -4.9);
            group.add(wallBack);

            // Glass Front
            const glassGeo = new THREE.BoxGeometry(14, 3.2, 0.1);
            const glassFront = new THREE.Mesh(glassGeo, materials.glass);
            glassFront.position.set(0, floorY + 1.6, 4.9);
            group.add(glassFront);
          }

          // Roof Slab
          const roofSlab = new THREE.Mesh(new THREE.BoxGeometry(14.5, 0.3, 10.5), materials.darkConcrete);
          roofSlab.position.y = 2 * 3.5 + 0.4;
          group.add(roofSlab);

          // Roof Structure (Metal beams)
          const beamGeo = new THREE.BoxGeometry(14.5, 0.1, 0.1);
          for (let i = 0; i < 6; i++) {
            const beam = new THREE.Mesh(beamGeo, materials.metal);
            beam.position.set(0, 7.6, -4 + i * 1.6);
            group.add(beam);
          }

          return group;
        };

        const building = buildBuilding();
        scene.add(building);
      }
    });

    const animate = () => {
      requestAnimationFrame(animate);
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    const handleResize = () => {
      if (!containerRef.current) return;
      camera.aspect = containerRef.current.clientWidth / containerRef.current.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(containerRef.current.clientWidth, containerRef.current.clientHeight);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      if (containerRef.current) {
        containerRef.current.removeChild(renderer.domElement);
      }
      renderer.dispose();
      if (ifcModel) {
        // Clean up IFC model if needed
      }
    };
  }, [isImported, loading, isFullscreen]);

  const renderTree = (items: TreeItem[], level = 0) => {
    return items.map(item => (
      <div key={item.id} className="select-none">
        <div 
          className={`flex items-center py-1 px-2 hover:bg-slate-100 cursor-pointer text-xs transition-colors ${level === 0 ? 'font-bold text-slate-700' : 'text-slate-600'}`}
          style={{ paddingLeft: `${level * 12 + 8}px` }}
          onClick={() => item.children && toggleTreeNode(item.id)}
        >
          <div className="w-4 h-4 flex items-center justify-center mr-1">
            {item.children ? (
              item.isOpen ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />
            ) : null}
          </div>
          <div className="w-4 h-4 flex items-center justify-center mr-2">
            {item.type === 'project' && <Layers className="w-3 h-3 text-orange-500" />}
            {item.type === 'building' && <Folder className="w-3 h-3 text-blue-500" />}
            {item.type === 'storey' && <Folder className="w-3 h-3 text-emerald-500" />}
            {item.type === 'category' && <Folder className="w-3 h-3 text-slate-400" />}
            {item.type === 'element' && <File className="w-3 h-3 text-slate-400" />}
          </div>
          <span className="truncate">{item.label}</span>
        </div>
        {item.isOpen && item.children && renderTree(item.children, level + 1)}
      </div>
    ));
  };

  if (!isImported) {
    return (
      <div className="h-[600px] bg-white rounded-xl border border-slate-200 border-dashed flex flex-col items-center justify-center text-center p-12">
        <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mb-6">
          <Box className="w-10 h-10 text-slate-300" />
        </div>
        <h3 className="text-xl font-bold text-slate-800 mb-2">Nenhum Modelo BIM Importado</h3>
        <p className="text-slate-500 max-w-md mb-8">
          Importe um arquivo IFC na guia "Orçamento" para visualizar o modelo 3D e extrair quantitativos automaticamente.
        </p>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 w-full max-w-2xl">
          <div className="p-4 bg-slate-50 rounded-lg border border-slate-100">
            <Rotate3D className="w-5 h-5 text-blue-500 mb-2 mx-auto" />
            <p className="text-xs font-bold text-slate-700">Visualização 3D</p>
            <p className="text-[10px] text-slate-500">Navegue pelo projeto em tempo real</p>
          </div>
          <div className="p-4 bg-slate-50 rounded-lg border border-slate-100">
            <MousePointer2 className="w-5 h-5 text-emerald-500 mb-2 mx-auto" />
            <p className="text-xs font-bold text-slate-700">Seleção de Itens</p>
            <p className="text-[10px] text-slate-500">Clique nos elementos para ver detalhes</p>
          </div>
          <div className="p-4 bg-slate-50 rounded-lg border border-slate-100">
            <ZoomIn className="w-5 h-5 text-orange-500 mb-2 mx-auto" />
            <p className="text-xs font-bold text-slate-700">Zoom e Detalhes</p>
            <p className="text-[10px] text-slate-500">Analise cada componente da obra</p>
          </div>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="h-[600px] bg-slate-900 rounded-xl flex flex-col items-center justify-center text-white">
        <Loader2 className="w-12 h-12 text-blue-500 animate-spin mb-4" />
        <p className="text-lg font-medium">Carregando Modelo 3D...</p>
        <p className="text-slate-400 text-sm mt-2">Processando geometrias e texturas</p>
      </div>
    );
  }

  return (
    <div ref={wrapperRef} className={`space-y-4 flex flex-col ${isFullscreen ? 'fixed inset-0 z-[9999] bg-slate-100 p-6' : ''}`}>
      <div className="flex justify-between items-center bg-white p-4 rounded-xl shadow-sm border border-slate-200 shrink-0">
        <div>
          <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
            <Box className="w-5 h-5 text-blue-600" />
            Visualizador BIM 3D
          </h3>
          <p className="text-slate-500 text-xs mt-0.5">Modelo extraído do arquivo IFC importado.</p>
        </div>
        <div className="flex gap-2">
          <button 
            onClick={toggleFullscreen}
            className="p-2 hover:bg-slate-100 rounded-lg transition-colors text-slate-600" 
            title={isFullscreen ? "Sair da Tela Cheia" : "Tela Cheia"}
          >
            {isFullscreen ? <Minimize2 className="w-5 h-5" /> : <Maximize2 className="w-5 h-5" />}
          </button>
        </div>
      </div>

      <div className={`flex-1 flex gap-4 min-h-0 ${isFullscreen ? 'h-full' : 'h-[600px]'}`}>
        {/* Sidebar Organization */}
        <div className="w-72 bg-white rounded-xl shadow-sm border border-slate-200 flex flex-col overflow-hidden shrink-0">
          <div className="flex border-b border-slate-100">
            <button 
              onClick={() => setActiveSidebarTab('tree')}
              className={`flex-1 py-3 text-[10px] font-bold uppercase tracking-wider transition-colors ${activeSidebarTab === 'tree' ? 'text-orange-600 border-b-2 border-orange-500' : 'text-slate-400 hover:text-slate-600'}`}
            >
              Estrutura
            </button>
            <button 
              onClick={() => setActiveSidebarTab('props')}
              className={`flex-1 py-3 text-[10px] font-bold uppercase tracking-wider transition-colors ${activeSidebarTab === 'props' ? 'text-orange-600 border-b-2 border-orange-500' : 'text-slate-400 hover:text-slate-600'}`}
            >
              Propriedades
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-2">
            {activeSidebarTab === 'tree' ? (
              <>
                <div className="relative mb-4">
                  <Search className="w-3 h-3 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input 
                    type="text" 
                    placeholder="Filtrar elementos..." 
                    className="w-full pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-100 rounded-lg text-[10px] outline-none focus:ring-1 focus:ring-orange-500"
                  />
                </div>
                <div className="space-y-0.5">
                  {renderTree(treeData)}
                </div>
              </>
            ) : (
              <div className="p-4 text-center space-y-4">
                <div className="w-12 h-12 bg-slate-50 rounded-full flex items-center justify-center mx-auto">
                  <Info className="w-6 h-6 text-slate-300" />
                </div>
                <p className="text-xs text-slate-500 italic">Selecione um elemento no modelo 3D para visualizar suas propriedades IFC.</p>
              </div>
            )}
          </div>
        </div>

        {/* 3D Viewer Area */}
        <div className="flex-1 relative bg-slate-900 rounded-xl overflow-hidden group border border-slate-800">
          <div ref={containerRef} className="w-full h-full" />
          
          {/* Controls Overlay */}
          <div className="absolute bottom-6 left-6 flex flex-col gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
            <div className="bg-white/10 backdrop-blur-md p-3 rounded-xl border border-white/20 text-white space-y-2">
              <div className="flex items-center gap-2 text-xs">
                <div className="w-2 h-2 bg-blue-500 rounded-full" />
                <span>Botão Esquerdo: Rotacionar</span>
              </div>
              <div className="flex items-center gap-2 text-xs">
                <div className="w-2 h-2 bg-emerald-500 rounded-full" />
                <span>Botão Direito: Panorâmica</span>
              </div>
              <div className="flex items-center gap-2 text-xs">
                <div className="w-2 h-2 bg-orange-500 rounded-full" />
                <span>Scroll: Zoom</span>
              </div>
            </div>
          </div>

          {/* Stats Overlay */}
          <div className="absolute top-6 right-6 bg-black/40 backdrop-blur-md p-4 rounded-xl border border-white/10 text-white">
            <div className="space-y-3">
              <div>
                <p className="text-[10px] uppercase tracking-wider text-slate-400 font-bold">Elementos</p>
                <p className="text-sm font-bold">142 Componentes</p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-wider text-slate-400 font-bold">Status</p>
                <p className="text-sm font-bold text-emerald-400">Renderizado</p>
              </div>
            </div>
          </div>

          {/* View Cube Mock */}
          <div className="absolute top-6 left-6 w-16 h-16 bg-white/5 backdrop-blur-sm border border-white/10 rounded flex items-center justify-center text-white text-[8px] font-bold uppercase pointer-events-none">
            <div className="relative w-full h-full flex items-center justify-center">
              <div className="absolute inset-0 border border-white/20 rotate-45 scale-75" />
              <span>Cubo de Vista</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
