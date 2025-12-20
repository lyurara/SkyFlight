import React, { useState, useEffect } from 'react';
import { MapPin, Navigation, X, Locate, Search, ArrowRight, Plane } from 'lucide-react';
import { useRealMapMode, Location } from '../../context/RealMapModeContext';

interface TravelModeSetupProps {
  onClose: () => void;
}

/**
 * 旅行模式设置组件
 * 允许用户选择起点和终点，配置旅行参数
 */
const TravelModeSetup: React.FC<TravelModeSetupProps> = ({ onClose }) => {
  const { 
    startTravel, 
    getUserLocation, 
    isLocating,
    currentLocation 
  } = useRealMapMode();
  
  const [startPoint, setStartPoint] = useState<Location | null>(null);
  const [endPoint, setEndPoint] = useState<Location | null>(null);
  const [isSearchingStart, setIsSearchingStart] = useState(false);
  const [isSearchingEnd, setIsSearchingEnd] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<Location[]>([]);
  const [activeField, setActiveField] = useState<'start' | 'end' | null>(null);
  
  // 预设的热门目的地
  const popularDestinations: Location[] = [
    { lng: 116.397428, lat: 39.90923, name: '北京天安门', address: '北京市东城区天安门广场' },
    { lng: 121.472644, lat: 31.231706, name: '上海东方明珠', address: '上海市浦东新区世纪大道1号' },
    { lng: 113.264385, lat: 23.129110, name: '广州塔', address: '广州市海珠区阅江西路222号' },
    { lng: 114.109497, lat: 22.396428, name: '深圳地王大厦', address: '深圳市罗湖区深南东路5002号' },
    { lng: 120.153576, lat: 30.287459, name: '杭州西湖', address: '浙江省杭州市西湖区' },
    { lng: 103.558052, lat: 36.064225, name: '兰州中山桥', address: '甘肃省兰州市城关区滨河路' },
    { lng: 108.948024, lat: 34.263161, name: '西安大雁塔', address: '陕西省西安市雁塔区' },
    { lng: 117.270739, lat: 31.861191, name: '合肥天鹅湖', address: '安徽省合肥市政务区' },
  ];
  
  // 使用当前位置作为起点
  const useCurrentLocation = async () => {
    const location = await getUserLocation();
    if (location) {
      setStartPoint(location);
    }
  };
  
  // 搜索地点
  const searchLocation = async (query: string) => {
    if (!query.trim() || typeof window.AMap === 'undefined') return;
    
    try {
      const placeSearch = new window.AMap.PlaceSearch({
        pageSize: 10,
        city: '全国',
      });
      
      placeSearch.search(query, (status: string, result: any) => {
        if (status === 'complete' && result.poiList && result.poiList.pois) {
          const locations: Location[] = result.poiList.pois.map((poi: any) => ({
            lng: poi.location.lng,
            lat: poi.location.lat,
            name: poi.name,
            address: poi.address,
          }));
          setSearchResults(locations);
        }
      });
    } catch (error) {
      console.error('搜索失败:', error);
    }
  };
  
  // 处理搜索
  const handleSearch = (query: string) => {
    setSearchQuery(query);
    if (query.length >= 2) {
      searchLocation(query);
    } else {
      setSearchResults([]);
    }
  };
  
  // 选择搜索结果
  const selectSearchResult = (location: Location) => {
    if (activeField === 'start') {
      setStartPoint(location);
      setIsSearchingStart(false);
    } else if (activeField === 'end') {
      setEndPoint(location);
      setIsSearchingEnd(false);
    }
    setSearchQuery('');
    setSearchResults([]);
    setActiveField(null);
  };
  
  // 开始旅行
  const handleStartTravel = () => {
    if (startPoint && endPoint) {
      startTravel(startPoint, endPoint);
      onClose();
    }
  };
  
  // 计算距离
  const calculateDistance = (p1: Location, p2: Location): number => {
    const R = 6371000;
    const lat1 = p1.lat * Math.PI / 180;
    const lat2 = p2.lat * Math.PI / 180;
    const deltaLat = (p2.lat - p1.lat) * Math.PI / 180;
    const deltaLng = (p2.lng - p1.lng) * Math.PI / 180;
    
    const a = Math.sin(deltaLat / 2) * Math.sin(deltaLat / 2) +
              Math.cos(lat1) * Math.cos(lat2) *
              Math.sin(deltaLng / 2) * Math.sin(deltaLng / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    
    return R * c;
  };
  
  const distance = startPoint && endPoint 
    ? calculateDistance(startPoint, endPoint) 
    : 0;
  const estimatedTime = distance / 50; // 50m/s平均速度
  
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm">
      <div className="bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 rounded-3xl shadow-2xl max-w-2xl w-full mx-4 max-h-[90vh] overflow-hidden border border-sky-cyan/30">
        {/* 标题栏 */}
        <div className="bg-gradient-to-r from-sky-cyan/20 to-sky-purple/20 p-6 border-b border-white/10">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-sky-cyan/20 rounded-xl flex items-center justify-center">
                <Plane className="w-6 h-6 text-sky-cyan" />
              </div>
              <div>
                <h2 className="text-2xl font-bold text-white">旅行模式设置</h2>
                <p className="text-sm text-gray-400">选择起点和终点，开启您的飞行之旅</p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="w-10 h-10 rounded-xl bg-white/5 hover:bg-white/10 flex items-center justify-center transition-colors"
            >
              <X className="w-5 h-5 text-gray-400" />
            </button>
          </div>
        </div>
        
        <div className="p-6 overflow-y-auto max-h-[calc(90vh-180px)]">
          {/* 起点选择 */}
          <div className="mb-6">
            <label className="flex items-center gap-2 text-sm font-medium text-gray-300 mb-3">
              <MapPin className="w-4 h-4 text-green-400" />
              起点
            </label>
            
            {!isSearchingStart ? (
              <div className="space-y-3">
                {startPoint ? (
                  <div className="bg-white/5 rounded-xl p-4 border border-green-400/30">
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="text-white font-medium">{startPoint.name}</div>
                        <div className="text-xs text-gray-400 mt-1">{startPoint.address}</div>
                        <div className="text-xs text-gray-500 mt-1">
                          {startPoint.lng.toFixed(6)}, {startPoint.lat.toFixed(6)}
                        </div>
                      </div>
                      <button
                        onClick={() => setStartPoint(null)}
                        className="text-gray-400 hover:text-white"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex gap-2">
                    <button
                      onClick={useCurrentLocation}
                      disabled={isLocating}
                      className="flex-1 bg-green-500/20 hover:bg-green-500/30 text-green-400 rounded-xl py-3 px-4 flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
                    >
                      <Locate className={`w-4 h-4 ${isLocating ? 'animate-pulse' : ''}`} />
                      <span className="text-sm font-medium">
                        {isLocating ? '定位中...' : '使用当前位置'}
                      </span>
                    </button>
                    <button
                      onClick={() => {
                        setIsSearchingStart(true);
                        setActiveField('start');
                      }}
                      className="flex-1 bg-white/5 hover:bg-white/10 text-white rounded-xl py-3 px-4 flex items-center justify-center gap-2 transition-colors"
                    >
                      <Search className="w-4 h-4" />
                      <span className="text-sm font-medium">搜索地点</span>
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-3">
                <div className="relative">
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => handleSearch(e.target.value)}
                    placeholder="搜索城市、地标、地址..."
                    autoFocus
                    className="w-full bg-white/10 text-white rounded-xl py-3 px-4 pl-10 outline-none focus:ring-2 focus:ring-sky-cyan/50"
                  />
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                </div>
                
                {searchResults.length > 0 && (
                  <div className="bg-white/5 rounded-xl overflow-hidden max-h-60 overflow-y-auto">
                    {searchResults.map((result, index) => (
                      <button
                        key={index}
                        onClick={() => selectSearchResult(result)}
                        className="w-full text-left p-3 hover:bg-white/5 transition-colors border-b border-white/5 last:border-0"
                      >
                        <div className="text-white text-sm">{result.name}</div>
                        <div className="text-xs text-gray-400 mt-1">{result.address}</div>
                      </button>
                    ))}
                  </div>
                )}
                
                <button
                  onClick={() => {
                    setIsSearchingStart(false);
                    setActiveField(null);
                    setSearchQuery('');
                    setSearchResults([]);
                  }}
                  className="text-sm text-gray-400 hover:text-white"
                >
                  取消
                </button>
              </div>
            )}
          </div>
          
          {/* 箭头 */}
          <div className="flex justify-center mb-6">
            <ArrowRight className="w-6 h-6 text-sky-cyan" />
          </div>
          
          {/* 终点选择 */}
          <div className="mb-6">
            <label className="flex items-center gap-2 text-sm font-medium text-gray-300 mb-3">
              <MapPin className="w-4 h-4 text-red-400" />
              终点
            </label>
            
            {!isSearchingEnd ? (
              <div className="space-y-3">
                {endPoint ? (
                  <div className="bg-white/5 rounded-xl p-4 border border-red-400/30">
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="text-white font-medium">{endPoint.name}</div>
                        <div className="text-xs text-gray-400 mt-1">{endPoint.address}</div>
                        <div className="text-xs text-gray-500 mt-1">
                          {endPoint.lng.toFixed(6)}, {endPoint.lat.toFixed(6)}
                        </div>
                      </div>
                      <button
                        onClick={() => setEndPoint(null)}
                        className="text-gray-400 hover:text-white"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    onClick={() => {
                      setIsSearchingEnd(true);
                      setActiveField('end');
                    }}
                    className="w-full bg-white/5 hover:bg-white/10 text-white rounded-xl py-3 px-4 flex items-center justify-center gap-2 transition-colors"
                  >
                    <Search className="w-4 h-4" />
                    <span className="text-sm font-medium">搜索目的地</span>
                  </button>
                )}
              </div>
            ) : (
              <div className="space-y-3">
                <div className="relative">
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => handleSearch(e.target.value)}
                    placeholder="搜索城市、地标、地址..."
                    autoFocus
                    className="w-full bg-white/10 text-white rounded-xl py-3 px-4 pl-10 outline-none focus:ring-2 focus:ring-sky-cyan/50"
                  />
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                </div>
                
                {searchResults.length > 0 && (
                  <div className="bg-white/5 rounded-xl overflow-hidden max-h-60 overflow-y-auto">
                    {searchResults.map((result, index) => (
                      <button
                        key={index}
                        onClick={() => selectSearchResult(result)}
                        className="w-full text-left p-3 hover:bg-white/5 transition-colors border-b border-white/5 last:border-0"
                      >
                        <div className="text-white text-sm">{result.name}</div>
                        <div className="text-xs text-gray-400 mt-1">{result.address}</div>
                      </button>
                    ))}
                  </div>
                )}
                
                <button
                  onClick={() => {
                    setIsSearchingEnd(false);
                    setActiveField(null);
                    setSearchQuery('');
                    setSearchResults([]);
                  }}
                  className="text-sm text-gray-400 hover:text-white"
                >
                  取消
                </button>
              </div>
            )}
          </div>
          
          {/* 热门目的地 */}
          {!isSearchingStart && !isSearchingEnd && !endPoint && (
            <div className="mb-6">
              <div className="text-sm font-medium text-gray-300 mb-3">热门目的地</div>
              <div className="grid grid-cols-2 gap-2">
                {popularDestinations.map((dest, index) => (
                  <button
                    key={index}
                    onClick={() => setEndPoint(dest)}
                    className="bg-white/5 hover:bg-white/10 rounded-lg p-3 text-left transition-colors"
                  >
                    <div className="text-white text-sm font-medium">{dest.name}</div>
                    <div className="text-xs text-gray-400 mt-1 truncate">{dest.address}</div>
                  </button>
                ))}
              </div>
            </div>
          )}
          
          {/* 路线信息 */}
          {startPoint && endPoint && (
            <div className="bg-gradient-to-r from-sky-cyan/10 to-sky-purple/10 rounded-xl p-4 border border-sky-cyan/30 mb-6">
              <div className="text-sm text-gray-300 mb-2">路线信息</div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <div className="text-xs text-gray-400">总距离</div>
                  <div className="text-lg font-bold text-sky-cyan">
                    {(distance / 1000).toFixed(1)} km
                  </div>
                </div>
                <div>
                  <div className="text-xs text-gray-400">预计时间</div>
                  <div className="text-lg font-bold text-sky-purple">
                    {estimatedTime < 60 
                      ? `${Math.round(estimatedTime)}秒` 
                      : `${(estimatedTime / 60).toFixed(1)}分钟`}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
        
        {/* 底部操作栏 */}
        <div className="bg-white/5 p-6 border-t border-white/10">
          <div className="flex gap-3">
            <button
              onClick={onClose}
              className="flex-1 bg-white/5 hover:bg-white/10 text-white rounded-xl py-3 px-4 font-medium transition-colors"
            >
              取消
            </button>
            <button
              onClick={handleStartTravel}
              disabled={!startPoint || !endPoint}
              className="flex-1 bg-gradient-to-r from-sky-cyan to-sky-purple hover:from-sky-cyan/80 hover:to-sky-purple/80 text-white rounded-xl py-3 px-4 font-medium transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              <Plane className="w-5 h-5" />
              开始旅行
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TravelModeSetup;

