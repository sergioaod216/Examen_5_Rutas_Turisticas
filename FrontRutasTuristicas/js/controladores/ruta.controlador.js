app.controller("RutaControlador", function ($scope, $timeout, CiudadServicio, TipoServicio, RutaServicio, ParadaServicio) {
    $scope.ciudades = [];
    $scope.tipos = [];
    $scope.rutas = [];
    $scope.paradas = [];
    $scope.ciudadSeleccionada = null;
    $scope.rutaSeleccionada = null;
    $scope.formRuta = {};
    $scope.formParada = {};
    $scope.mostrarFormRuta = false;
    $scope.mostrarFormParada = false;
    $scope.errorMapa = false;
    $scope.fondoVisible = true;

    let miMapa = null;
    let marcadores = [];
    let lineaRuta = null;
    let capaMapa = null;

    $scope.mostrarError = () => {
        alert("No se pudo realizar la operación. Verifica la conexión y los datos ingresados.");
    };

    $scope.inicializar = () => {
        CiudadServicio.listar().then(respuesta => {
            $scope.ciudades = respuesta;
        }).catch($scope.mostrarError);
        TipoServicio.listar().then(respuesta => {
            $scope.tipos = respuesta;
        }).catch($scope.mostrarError);
    };

    // Ciudades y rutas de la ciudad seleccionada.
    $scope.seleccionarCiudad = (ciudad) => {
        $scope.ciudadSeleccionada = ciudad;
        $scope.rutaSeleccionada = null;
        $scope.rutas = [];
        $scope.paradas = [];
        $scope.cancelarRuta();
        $scope.cancelarParada();
        $scope.cargarRutasCiudad(ciudad.id);
    };

    $scope.cargarRutasCiudad = (idCiudad) => {
        RutaServicio.listarPorCiudad(idCiudad).then(respuesta => {
            if ($scope.ciudadSeleccionada.id === idCiudad) {
                $scope.rutas = respuesta.map(rutaJson => new Ruta(rutaJson));
            }
        }).catch($scope.mostrarError);
    };

    $scope.nuevaRuta = () => {
        $scope.formRuta = {id: 0, nombre: "", descripcion: "", idTipo: null};
        $scope.mostrarFormRuta = true;
    };

    $scope.editarRuta = (ruta) => {
        $scope.formRuta = angular.copy(ruta);
        $scope.formRuta.idTipo = ruta.tipo.id;
        $scope.mostrarFormRuta = true;
    };

    $scope.cancelarRuta = () => {
        $scope.formRuta = {};
        $scope.mostrarFormRuta = false;
    };

    $scope.guardarRuta = () => {
        const idCiudad = $scope.ciudadSeleccionada.id;
        const rutaGuardar = new Ruta($scope.formRuta);
        rutaGuardar.ciudad = {id: idCiudad};
        rutaGuardar.tipo = {id: $scope.formRuta.idTipo};
        let solicitud;
        if (rutaGuardar.id) {
            solicitud = RutaServicio.modificar(rutaGuardar);
        } else {
            solicitud = RutaServicio.agregar(rutaGuardar);
        }
        solicitud.then(respuesta => {
            if (!respuesta) {
                $scope.mostrarError();
                return;
            }
            if ($scope.ciudadSeleccionada.id !== idCiudad) return;
            if ($scope.rutaSeleccionada && $scope.rutaSeleccionada.id === rutaGuardar.id) {
                $scope.rutaSeleccionada.nombre = rutaGuardar.nombre;
                $scope.rutaSeleccionada.descripcion = rutaGuardar.descripcion;
            }
            $scope.cancelarRuta();
            $scope.cargarRutasCiudad(idCiudad);
        }).catch($scope.mostrarError);
    };

    $scope.eliminarRuta = (ruta) => {
        if (!confirm("¿Deseas eliminar esta ruta y todas sus paradas?")) return;
        const idCiudad = $scope.ciudadSeleccionada.id;
        RutaServicio.eliminar(ruta.id).then(respuesta => {
            if (!respuesta) {
                $scope.mostrarError();
                return;
            }
            if ($scope.ciudadSeleccionada.id !== idCiudad) return;
            if ($scope.rutaSeleccionada && $scope.rutaSeleccionada.id === ruta.id) {
                $scope.rutaSeleccionada = null;
                $scope.paradas = [];
                $scope.cancelarParada();
            }
            $scope.cancelarRuta();
            $scope.cargarRutasCiudad(idCiudad);
        }).catch($scope.mostrarError);
    };

    // Paradas de la ruta seleccionada, ordenadas desde la API.
    $scope.seleccionarRuta = (ruta) => {
        $scope.rutaSeleccionada = ruta;
        $scope.paradas = [];
        $scope.cancelarParada();
        $scope.cargarParadasRuta(ruta.id);
    };

    $scope.cargarParadasRuta = (idRuta) => {
        ParadaServicio.listarPorRuta(idRuta).then(respuesta => {
            if ($scope.rutaSeleccionada && $scope.rutaSeleccionada.id === idRuta) {
                $scope.paradas = respuesta.map(paradaJson => new Parada(paradaJson));
                $scope.actualizarMapa();
            }
        }).catch($scope.mostrarError);
    };

    $scope.nuevaParada = () => {
        let siguienteOrden = 1;
        $scope.paradas.forEach(parada => {
            if (parada.orden >= siguienteOrden) siguienteOrden = parada.orden + 1;
        });
        $scope.formParada = {id: 0, orden: siguienteOrden, nombre: "", latitud: null,
            longitud: null, tiempo: null, descripcion: ""};
        $scope.mostrarFormParada = true;
    };

    $scope.editarParada = (parada) => {
        $scope.formParada = angular.copy(parada);
        $scope.mostrarFormParada = true;
    };

    $scope.cancelarParada = () => {
        $scope.formParada = {};
        $scope.mostrarFormParada = false;
    };

    $scope.guardarParada = () => {
        const idRuta = $scope.rutaSeleccionada.id;
        const paradaGuardar = new Parada($scope.formParada);
        paradaGuardar.ruta = {id: idRuta};
        let solicitud;
        if (paradaGuardar.id) {
            solicitud = ParadaServicio.modificar(paradaGuardar);
        } else {
            solicitud = ParadaServicio.agregar(paradaGuardar);
        }
        solicitud.then(respuesta => {
            if (!respuesta) {
                $scope.mostrarError();
                return;
            }
            if ($scope.rutaSeleccionada && $scope.rutaSeleccionada.id === idRuta) {
                $scope.cancelarParada();
                $scope.cargarParadasRuta(idRuta);
            }
        }).catch($scope.mostrarError);
    };

    $scope.eliminarParada = (parada) => {
        if (!confirm("¿Deseas eliminar esta parada?")) return;
        const idRuta = $scope.rutaSeleccionada.id;
        ParadaServicio.eliminar(parada.id).then(respuesta => {
            if (!respuesta) {
                $scope.mostrarError();
                return;
            }
            if ($scope.rutaSeleccionada && $scope.rutaSeleccionada.id === idRuta) {
                $scope.cancelarParada();
                $scope.cargarParadasRuta(idRuta);
            }
        }).catch($scope.mostrarError);
    };

    // Mapa de Leaflet: se dibujan las paradas en el orden de la ruta.
    $scope.actualizarMapa = () => {
        $timeout(() => {
            if (!$scope.rutaSeleccionada || !document.getElementById("mapa-rutas")) return;
            if (typeof L === "undefined") {
                $scope.errorMapa = true;
                return;
            }
            if (!miMapa) {
                miMapa = L.map("mapa-rutas").setView([6.2442, -75.5812], 13);
                capaMapa = L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
                    maxZoom: 19,
                    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
                    referrerPolicy: "strict-origin-when-cross-origin"
                });
                capaMapa.on("tileerror", () => {
                    $scope.$evalAsync(() => { $scope.errorMapa = true; });
                });
                capaMapa.addTo(miMapa);
            } else {
                marcadores.forEach(marcador => miMapa.removeLayer(marcador));
                if (lineaRuta) miMapa.removeLayer(lineaRuta);
                marcadores = [];
                lineaRuta = null;
            }
            miMapa.invalidateSize();
            const coordenadas = [];
            $scope.paradas.forEach(parada => {
                const punto = [Number(parada.latitud), Number(parada.longitud)];
                coordenadas.push(punto);
                const contenido = document.createElement("div");
                contenido.textContent = parada.orden + ". " + parada.nombre;
                const marcador = L.marker(punto).addTo(miMapa).bindPopup(contenido);
                marcadores.push(marcador);
            });
            if (coordenadas.length > 1) {
                lineaRuta = L.polyline(coordenadas, {color: "#0d6efd", weight: 4, dashArray: "7, 7"}).addTo(miMapa);
                miMapa.fitBounds(lineaRuta.getBounds(), {padding: [35, 35], maxZoom: 17});
            } else if (coordenadas.length === 1) {
                miMapa.setView(coordenadas[0], 15);
            } else {
                miMapa.setView([Number($scope.ciudadSeleccionada.latitud), Number($scope.ciudadSeleccionada.longitud)], 13);
            }
        }, 100);
    };

    // Permite ocultar el fondo si el servidor de mapas lo bloquea.
    $scope.cambiarFondoMapa = () => {
        if (!miMapa || !capaMapa) return;
        if ($scope.fondoVisible) {
            miMapa.removeLayer(capaMapa);
            $scope.fondoVisible = false;
        } else {
            capaMapa.addTo(miMapa);
            $scope.fondoVisible = true;
            $scope.errorMapa = false;
        }
    };

    $scope.inicializar();
});
